/**
 * Script de compilación y validación de artefactos (Etapa Build del Pipeline CI/CD).
 *
 * Responsabilidades:
 * 1. Verificar la sintaxis de todos los archivos JavaScript en `src/` mediante `node --check`.
 * 2. Validar la integridad de los archivos estáticos del cliente web.
 * 3. Generar el manifiesto de compilación `dist/build-manifest.json` con metadatos del build.
 */

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const rootDir = path.resolve(__dirname, '..');
const srcDir = path.join(rootDir, 'src');
const distDir = path.join(rootDir, 'dist');
const pkg = require(path.join(rootDir, 'package.json'));

/**
 * Recorre recursivamente un directorio y devuelve las rutas de archivos con extensión `.js`.
 * @param {string} dir - Directorio inicial de búsqueda.
 * @returns {string[]} Lista de rutas absolutas a archivos `.js`.
 */
function collectJsFiles(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectJsFiles(fullPath));
    } else if (entry.isFile() && entry.name.endsWith('.js')) {
      files.push(fullPath);
    }
  }
  return files;
}

function runBuild() {
  console.log('=== [BUILD] Iniciando validación y empaquetado del proyecto ===');
  const jsFiles = collectJsFiles(srcDir);

  if (jsFiles.length === 0) {
    throw new Error('No se encontraron archivos fuente JavaScript en src/.');
  }

  // Verificar sintaxis de cada archivo fuente
  for (const filePath of jsFiles) {
    execFileSync(process.execPath, ['--check', filePath], { stdio: 'pipe' });
    console.log(`  [OK] Sintaxis verificada: ${path.relative(rootDir, filePath)}`);
  }

  // Verificar existencia de archivos públicos requeridos
  const requiredAssets = [
    path.join(srcDir, 'public', 'index.html'),
    path.join(srcDir, 'public', 'styles.css'),
    path.join(srcDir, 'public', 'app.js')
  ];
  for (const asset of requiredAssets) {
    if (!fs.existsSync(asset)) {
      throw new Error(`Falta archivo estático requerido: ${path.relative(rootDir, asset)}`);
    }
    console.log(`  [OK] Recurso web verificado: ${path.relative(rootDir, asset)}`);
  }

  // Crear manifiesto de compilación en dist/
  fs.mkdirSync(distDir, { recursive: true });
  const manifest = {
    name: pkg.name,
    version: pkg.version,
    buildNumber: process.env.BUILD_NUMBER || 'local',
    gitCommit: process.env.GIT_COMMIT || 'local-dev',
    nodeVersion: process.version,
    builtAt: new Date().toISOString(),
    checkedFiles: jsFiles.length
  };

  const manifestPath = path.join(distDir, 'build-manifest.json');
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');

  console.log(`=== [BUILD] Compilación completada correctamente (${jsFiles.length} archivos verificados) ===`);
  console.log(`=== [BUILD] Manifiesto generado en: ${path.relative(rootDir, manifestPath)} ===`);
}

runBuild();
