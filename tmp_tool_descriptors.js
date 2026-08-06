const fs = require('fs');
const sourceDir = 'c:\\Users\\ratus\\.trae\\mcps\\s_prototype-b3768196\\custom_6a5a47aa52a3a07c40db3442\\mcp_supabase';
const targetDir = 'c:\\Users\\ratus\\.trae\\mcps\\s_ticketing-system-b0227c80\\solo_agent_lite\\mcp_supabase';

// Ensure tools directory exists
const toolsDir = targetDir + '\\tools';
if (!fs.existsSync(toolsDir)) {
  fs.mkdirSync(toolsDir, { recursive: true });
}

// Copy all tool files
const toolFiles = fs.readdirSync(sourceDir + '\\tools');
for (const file of toolFiles) {
  fs.copyFileSync(sourceDir + '\\tools\\' + file, toolsDir + '\\' + file);
  console.log('Copied: ' + file);
}

// Copy SERVER_METADATA.json
fs.copyFileSync(sourceDir + '\\SERVER_METADATA.json', targetDir + '\\SERVER_METADATA.json');
console.log('Copied: SERVER_METADATA.json');

// List final contents
const allFiles = fs.readdirSync(toolsDir);
console.log('\\nTotal tool files: ' + allFiles.length);
console.log(allFiles.join('\\n'));
