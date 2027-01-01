import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import {VitePWA} from 'vite-plugin-pwa';
export default defineConfig({plugins:[react(),VitePWA({registerType:'autoUpdate',manifest:{name:'WetoSoft Food',short_name:'WetoSoft Food',description:'Gestão para negócios alimentares.',lang:'pt',start_url:'/',display:'standalone',background_color:'#f4f7f5',theme_color:'#173f35',icons:[]},workbox:{navigateFallback:'/index.html'}})]});
