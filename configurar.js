const fs = require('node:fs');
const path = require('node:path');

const envPath = path.join(__dirname, '.env.local');
const configPath = path.join(__dirname, 'config.local.js');

if (!fs.existsSync(envPath)) {
    console.error('Arquivo .env.local não encontrado. Copie .env.example e preencha os valores.');
    process.exit(1);
}

const values = {};
for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) {
        continue;
    }

    const separator = trimmed.indexOf('=');
    if (separator <= 0) {
        console.error('Linha inválida em .env.local. Use o formato NOME=valor.');
        process.exit(1);
    }

    const name = trimmed.slice(0, separator).trim();
    if (Object.prototype.hasOwnProperty.call(values, name)) {
        console.error(`Variável duplicada em .env.local: ${name}`);
        process.exit(1);
    }
    values[name] = trimmed.slice(separator + 1).trim();
}

if (!values.SUPABASE_URL || !values.SUPABASE_ANON_KEY) {
    console.error('Preencha SUPABASE_URL e SUPABASE_ANON_KEY em .env.local.');
    process.exit(1);
}

const config = {
    url: values.SUPABASE_URL.replace(/\/+$/, ''),
    anonKey: values.SUPABASE_ANON_KEY
};
fs.writeFileSync(configPath, `window.SUPABASE_CONFIG = ${JSON.stringify(config, null, 4)};\n`);
console.log('Configuração local gerada. Abra index.html no navegador.');
