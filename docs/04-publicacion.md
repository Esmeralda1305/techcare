# Publicar TechCare con HTTPS

Antes de publicar, configura Supabase (README) y agrega tus imágenes.

## Opción A: Netlify Drop (la más rápida)
1. `npm install` y `npm run build`.
2. Entra a <https://app.netlify.com/drop>, inicia sesión y arrastra la carpeta `dist`.
3. Copia la URL `https://….netlify.app`.
4. Revisa que el sitio sea público (ábrelo en una ventana privada y en otro dispositivo). Si pide contraseña,
   reclama el sitio con tu cuenta o ajusta su visibilidad.

También se incluye `techcare-dist.zip`, ya compilado, para probar sin instalar nada. Ese paquete trae los marcadores
de imagen y no tiene Supabase configurado; para activarlo, edita `config.js` dentro de la carpeta descomprimida
antes de arrastrarla.

## Opción B: GitHub + GitHub Pages (entrega repositorio y URL)
1. Crea un repositorio y sube todo el proyecto (sin `node_modules` ni `dist`):
   ```bash
   git init
   git add .
   git commit -m "TechCare 1.0"
   git branch -M main
   git remote add origin https://github.com/TU-USUARIO/techcare.git
   git push -u origin main
   ```
2. En el repositorio: **Settings > Pages > Source: GitHub Actions**.
3. En **Actions**, ejecuta "Publicar en GitHub Pages" (o haz otro push).
4. La URL será `https://TU-USUARIO.github.io/techcare/`. Las rutas son relativas, así que funciona en la subcarpeta.

Si el flujo avisa que una acción está obsoleta, actualiza su número de versión en `.github/workflows/deploy.yml`.
GitHub Pages ignora el archivo `_headers`.

## Opción C: Netlify o Vercel conectados a GitHub
Importa el repositorio. `netlify.toml` y `vercel.json` ya indican el comando (`npm run build`) y la carpeta (`dist`).

## Publicar una actualización
Cambia el código, publica de nuevo y abre la app: en **Estado > Buscar actualizaciones** aparecerá el aviso.

## Lista de verificación
- [ ] La URL abre con HTTPS desde otro dispositivo y otra red.
- [ ] **Estado** indica Service Worker activo y Supabase configurado.
- [ ] Se puede instalar.
- [ ] Un diagnóstico aparece en la tabla de Supabase.
- [ ] En modo avión abre, diagnostica y luego sincroniza.
- [ ] La URL y el repositorio están en el README y se subieron a ambas plataformas solicitadas.
