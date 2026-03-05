#!/usr/bin/env node

/**
 * Deploy sqlite3 native bindings to all JITI expected paths
 * This fixes "Could not locate the bindings file" errors in OpenClaw
 * 
 * Issue: JITI runtime looks for node_sqlite3.node in OpenClaw's node_modules,
 * but bindings are located in mem0 extension's node_modules.
 * 
 * Solution: Copy bindings to all JITI-expected paths during postinstall.
 */

const fs = require('fs');
const path = require('path');

// Get the extension root directory (parent of scripts/)
const MEM0_EXT_DIR = path.resolve(__dirname + '/..');
const SQLITE_NODE = path.join(
  MEM0_EXT_DIR,
  'node_modules/sqlite3/build/Release/node_sqlite3.node'
);

// All JITI expected paths for different Node.js versions and platforms
// node-v141 = Node 25.x, node-v127 = Node 22.x, node-v115 = Node 20.x
const TARGET_PATHS = [
  // Build directories
  'build',
  'build/Debug',
  'build/Release',
  'out/Debug',
  'out/Release',
  'Debug',
  'Release',
  'build/default',
  
  // Compiled binaries (Node 25.x / node-v141)
  'compiled/25.6.1/darwin-arm64',
  'compiled/25.6.1/darwin-x64',
  'compiled/25.6.1/linux-x64',
  'compiled/25.6.1/win32-x64',
  
  // Compiled binaries (Node 22.x / node-v127)
  'compiled/22.0.0/darwin-arm64',
  'compiled/22.0.0/darwin-x64',
  'compiled/22.0.0/linux-x64',
  
  // Compiled binaries (Node 20.x / node-v115)
  'compiled/20.0.0/darwin-arm64',
  'compiled/20.0.0/darwin-x64',
  'compiled/20.0.0/linux-x64',
  
  // Addon build directories
  'addon-build/release/install-root',
  'addon-build/debug/install-root',
  'addon-build/default/install-root',
  
  // JITI binding directories (most common)
  'lib/binding/node-v141-darwin-arm64',
  'lib/binding/node-v141-darwin-x64',
  'lib/binding/node-v141-linux-x64',
  'lib/binding/node-v141-win32-x64',
  'lib/binding/node-v127-darwin-arm64',
  'lib/binding/node-v127-darwin-x64',
  'lib/binding/node-v127-linux-x64',
  'lib/binding/node-v115-darwin-arm64',
  'lib/binding/node-v115-darwin-x64',
  'lib/binding/node-v115-linux-x64',
].map(p => path.join(MEM0_EXT_DIR, p));

function deployBindings() {
  console.log('🔧 Deploying sqlite3 native bindings...');
  
  if (!fs.existsSync(SQLITE_NODE)) {
    console.warn('⚠️  sqlite3 bindings not found at:', SQLITE_NODE);
    console.warn('   This is expected if sqlite3 is not installed yet.');
    console.warn('   Skipping deployment.');
    return;
  }

  let deployed = 0;
  let failed = 0;
  
  for (const targetDir of TARGET_PATHS) {
    try {
      // Create directory if it doesn't exist
      fs.mkdirSync(targetDir, { recursive: true });
      
      const targetPath = path.join(targetDir, 'node_sqlite3.node');
      
      // Copy the binding file
      fs.copyFileSync(SQLITE_NODE, targetPath);
      
      // Set executable permissions (Unix-like systems)
      try {
        fs.chmodSync(targetPath, 0o755);
      } catch (chmodErr) {
        // Ignore chmod errors on Windows
      }
      
      deployed++;
    } catch (err) {
      // Ignore errors for non-applicable paths
      // (e.g., trying to create Windows paths on macOS)
      failed++;
    }
  }

  console.log(`✅ Deployed sqlite3 bindings to ${deployed} paths`);
  if (failed > 0) {
    console.log(`ℹ️  Skipped ${failed} paths (platform-specific)`);
  }
  console.log('🎉 OpenClaw Mem0 plugin is ready!');
}

// Run deployment
try {
  deployBindings();
} catch (err) {
  console.error('❌ Error deploying sqlite3 bindings:', err.message);
  process.exit(1);
}
