import { useEffect, useState, type FormEvent } from 'react';
import {
  activateLicense,
  createInstallationId,
  fetchPublicSigningKey,
  getCachedPublicKey,
  getLicenseStatus,
  getStoredLicense,
  LicensingApiError,
  refreshLicense,
  saveCachedPublicKey,
  saveStoredLicense,
  verifyLicenseToken,
  type LicenseClaims,
  type LicensingConfig
} from '@wetosoft/licensing-client';

type ViewState =
  | { screen: 'checking'; message: string }
  | { screen: 'activation'; error?: string }
  | { screen: 'ready'; claims: LicenseClaims; connection: 'online' | 'offline' }
  | { screen: 'blocked'; title: string; message: string; code?: string }
  | { screen: 'config'; message: string };

const config: LicensingConfig = {
  apiBaseUrl: import.meta.env.VITE_LICENSING_API_BASE_URL ?? '',
  issuer: import.meta.env.VITE_LICENSING_ISSUER ?? 'urn:wetosoft:licensing-server',
  audience: import.meta.env.VITE_LICENSING_AUDIENCE ?? 'urn:wetosoft:client'
};

function isNetworkFailure(error: unknown): boolean {
  return error instanceof Error && error.message === 'LICENSING_NETWORK_UNAVAILABLE';
}
function isTemporaryServerFailure(error: unknown): boolean {
  return error instanceof LicensingApiError && error.status >= 500;
}
function friendlyError(error: unknown): string {
  const code = error instanceof Error ? error.message : 'UNKNOWN_ERROR';
  const messages: Record<string, string> = {
    ACTIVATION_CODE_NOT_FOUND: 'Este código de ativação não foi encontrado.',
    INVALID_ACTIVATION_CODE: 'O formato do código de ativação é inválido.',
    ACTIVATION_CODE_ALREADY_USED: 'Este código já foi utilizado noutra instalação.',
    ACTIVATION_CODE_REVOKED: 'Este código de ativação foi revogado.',
    LICENSE_EXPIRED: 'Esta licença expirou. Contacte o suporte para renovar.',
    LICENSE_SUSPENDED: 'Esta licença está suspensa. Contacte o suporte.',
    LICENSE_REVOKED: 'Esta licença foi revogada. Contacte o suporte.',
    LICENSE_NOT_ACTIVE: 'Esta licença não está ativa.',
    LICENSE_NOT_STARTED: 'O período desta licença ainda não começou.',
    TENANT_SUSPENDED: 'A conta da empresa está suspensa.',
    TENANT_CLOSED: 'A conta da empresa foi encerrada.',
    INSTALLATION_NOT_ACTIVE: 'Esta instalação não está ativa.',
    LICENSE_OR_INSTALLATION_NOT_FOUND: 'A licença ou esta instalação não foi encontrada.',
    LICENSING_NETWORK_UNAVAILABLE: 'Não foi possível contactar o servidor de licenciamento.',
    LICENSE_SIGNING_NOT_CONFIGURED: 'O serviço de licenciamento está temporariamente indisponível.',
    LICENSING_PUBLIC_KEY_INVALID: 'A chave pública recebida do servidor não é válida.',
    LICENSING_INSTALLATION_MISMATCH: 'A licença pertence a outra instalação.',
    LICENSING_TOKEN_TYPE_INVALID: 'O tipo de autorização recebido não é válido.',
    LICENSING_KEY_ID_INVALID: 'A chave de assinatura não corresponde à configuração esperada.'
  };
  return messages[code] ?? 'Não foi possível validar a licença. Tente novamente ou contacte o suporte.';
}

export default function App() {
  const [view, setView] = useState<ViewState>({ screen: 'checking', message: 'A verificar a licença deste dispositivo…' });
  const [activationCode, setActivationCode] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let alive = true;
    async function initialize() {
      if (!config.apiBaseUrl) {
        setView({ screen: 'config', message: 'Falta configurar VITE_LICENSING_API_BASE_URL no ambiente de execução.' });
        return;
      }
      try {
        const installationId = createInstallationId();
        const saved = await getStoredLicense();
        if (!saved) {
          if (alive) setView({ screen: 'activation' });
          return;
        }

        let publicKey = await getCachedPublicKey();
        try {
          publicKey = await fetchPublicSigningKey(config);
          await saveCachedPublicKey(publicKey);
        } catch (error) {
          if (!publicKey || (!isNetworkFailure(error) && !isTemporaryServerFailure(error))) throw error;
        }

        const claims = await verifyLicenseToken(saved.token, publicKey!, config, installationId);
        if (!alive) return;

        try {
          const status = await getLicenseStatus(config, saved.licenseId, installationId);
          if (status.status !== 'ACTIVE') {
            setView({
              screen: 'blocked',
              title: status.status === 'EXPIRED' ? 'Licença expirada' : 'Licença indisponível',
              message: friendlyError(status.status === 'EXPIRED' ? 'LICENSE_EXPIRED' : status.status === 'SUSPENDED' ? 'LICENSE_SUSPENDED' : status.status === 'REVOKED' ? 'LICENSE_REVOKED' : status.status === 'TENANT_SUSPENDED' ? 'TENANT_SUSPENDED' : status.status === 'TENANT_CLOSED' ? 'TENANT_CLOSED' : 'LICENSE_NOT_ACTIVE'),
              code: status.status
            });
            return;
          }
          try {
            const renewed = await refreshLicense(config, saved.licenseId, installationId);
            const refreshedClaims = await verifyLicenseToken(renewed.token, publicKey!, config, installationId);
            await saveStoredLicense({
              token: renewed.token,
              licenseId: renewed.licenseId,
              tenantId: refreshedClaims.tenantId,
              expiresAt: renewed.expiresAt,
              savedAt: new Date().toISOString()
            });
            if (alive) setView({ screen: 'ready', claims: refreshedClaims, connection: 'online' });
          } catch (error) {
            if (isNetworkFailure(error) || isTemporaryServerFailure(error)) {
              if (alive) setView({ screen: 'ready', claims, connection: 'offline' });
            } else {
              throw error;
            }
          }
        } catch (error) {
          if (isNetworkFailure(error) || isTemporaryServerFailure(error)) {
            if (alive) setView({ screen: 'ready', claims, connection: 'offline' });
          } else {
            throw error;
          }
        }
      } catch (error) {
        if (!alive) return;
        if (error instanceof Error && error.message === 'ERR_JWT_EXPIRED') {
          setView({ screen: 'blocked', title: 'Licença expirada', message: 'A autorização local expirou. Ligue-se à internet e contacte o suporte para renovar.' });
        } else {
          setView({ screen: 'blocked', title: 'Não foi possível validar', message: friendlyError(error), code: error instanceof Error ? error.message : undefined });
        }
      }
    }
    void initialize();
    return () => { alive = false; };
  }, []);

  async function handleActivation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    if (!config.apiBaseUrl) {
      setView({ screen: 'config', message: 'Falta configurar o endereço do servidor de licenciamento.' });
      return;
    }
    const code = activationCode.trim().toUpperCase();
    if (!/^[A-Z0-9_-]{8,128}$/.test(code)) {
      setView({ screen: 'activation', error: 'Introduza um código de ativação válido.' });
      return;
    }
    setSubmitting(true);
    setView({ screen: 'checking', message: 'A contactar o servidor e a validar o código…' });
    let activationRequestStarted = false;
    try {
      const installationId = createInstallationId();
      // Obter e guardar a chave pública ANTES de consumir o código de ativação.
      const publicKey = await fetchPublicSigningKey(config);
      await saveCachedPublicKey(publicKey);
      activationRequestStarted = true;
      const result = await activateLicense(config, code, installationId);
      const claims = await verifyLicenseToken(result.token, publicKey, config, installationId);
      await saveStoredLicense({
        token: result.token,
        licenseId: result.licenseId,
        tenantId: result.tenantId,
        expiresAt: result.expiresAt,
        savedAt: new Date().toISOString()
      });
      setActivationCode('');
      setView({ screen: 'ready', claims, connection: 'online' });
    } catch (error) {
      setView({
        screen: 'activation',
        error: error instanceof Error && error.message === 'LICENSING_NETWORK_UNAVAILABLE'
          ? activationRequestStarted
            ? 'A ligação caiu durante a ativação. A resposta pode ter-se perdido; tente novamente neste mesmo dispositivo com o mesmo código. O servidor permite repetir a ativação com segurança.'
            : 'Sem ligação ao servidor. O código ainda não foi enviado. Verifique a internet e tente novamente.'
          : friendlyError(error)
      });
    } finally {
      setSubmitting(false);
    }
  }

  if (view.screen === 'checking') {
    return <main className="page"><Brand/><section className="panel centered"><span className="spinner"/><h2>A preparar o WetoSoft Food</h2><p>{view.message}</p></section></main>;
  }

  if (view.screen === 'config') {
    return <main className="page"><Brand/><section className="panel"><div className="notice warning">Configuração necessária</div><h2>Servidor de licenciamento</h2><p>{view.message}</p><p className="muted">Configure o ficheiro .env com o endereço da API e volte a iniciar a aplicação.</p></section></main>;
  }

  if (view.screen === 'activation') {
    return <main className="page"><Brand/><section className="panel">
      <div className="eyebrow">Primeira utilização</div><h2>Ativar o WetoSoft Food</h2>
      <p className="muted">Introduza o código de ativação fornecido pela WetoSoft para associar esta instalação à licença da sua empresa.</p>
      {view.error && <div className="notice error" role="alert">{view.error}</div>}
      <form onSubmit={handleActivation}>
        <label htmlFor="activation-code">Código de ativação</label>
        <input id="activation-code" autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="Ex.: XXXX-XXXX-XXXX" value={activationCode} onChange={event => setActivationCode(event.target.value)} disabled={submitting}/>
        <button type="submit" disabled={submitting || !activationCode.trim()}>{submitting ? 'A validar…' : 'Ativar licença'}</button>
      </form>
      <p className="fine-print">O código é utilizado apenas na ativação inicial. Depois disso, a licença fica associada a este dispositivo.</p>
    </section></main>;
  }

  if (view.screen === 'blocked') {
    return <main className="page"><Brand/><section className="panel">
      <div className="notice error">Acesso não autorizado</div><h2>{view.title}</h2><p>{view.message}</p>
      {view.code && <p className="fine-print">Código: {view.code}</p>}
      <p className="muted">Os dados locais não foram apagados. Quando a licença for regularizada, poderá voltar a validar o acesso.</p>
      <button className="secondary" onClick={() => window.location.reload()}>Tentar novamente</button>
    </section></main>;
  }

  const expires = new Date(view.claims.expiresAt).toLocaleDateString('pt-PT');
  return <main className="page dashboard">
    <Brand/>
    <section className="panel welcome-panel">
      <div className="topline"><span className={view.connection === 'online' ? 'connection online' : 'connection offline'}>{view.connection === 'online' ? 'Ligado ao servidor' : 'A operar offline'}</span><span className="license-pill">Licença válida</span></div>
      <div className="eyebrow">Bem-vindo ao seu espaço de gestão</div><h2>{view.claims.company}</h2>
      <p className="muted">A licença do WetoSoft Food foi validada neste dispositivo.</p>
      <div className="license-details"><div><span>Plano</span><strong>{view.claims.plan}</strong></div><div><span>Validade até</span><strong>{expires}</strong></div><div><span>Identificação</span><strong>{view.claims.licenseId.slice(0, 8)}…</strong></div></div>
      <div className="coming-soon"><span className="coming-icon">W</span><div><strong>O espaço de trabalho está a ser preparado</strong><p>Os módulos de vendas, atendimento, stock e gestão serão construídos nesta base.</p></div></div>
    </section>
    <footer>WetoSoft Food · Gestão inteligente para negócios alimentares</footer>
  </main>;
}

function Brand() {
  return <header className="brand"><div className="brand-mark">W</div><div><strong>WetoSoft <span>Food</span></strong><small>Gestão para negócios alimentares</small></div></header>;
}
