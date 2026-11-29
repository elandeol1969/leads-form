const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { test } = require('node:test');
const vm = require('node:vm');

function fixture(t) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'leads-form-test-'));
    t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
    fs.copyFileSync(path.join(__dirname, 'configurar.js'), path.join(dir, 'configurar.js'));
    for (const file of ['index.html', 'script.js', 'style.css', 'favicon.png']) {
        fs.copyFileSync(path.join(__dirname, file), path.join(dir, file));
    }
    return dir;
}

function run(dir, args, vars = {}) {
    const env = { ...process.env };
    delete env.SUPABASE_URL;
    delete env.SUPABASE_ANON_KEY;
    return spawnSync(process.execPath, [path.join(dir, 'configurar.js'), ...args], {
        cwd: dir,
        env: { ...env, ...vars },
        encoding: 'utf8'
    });
}

function readConfig(file) {
    const context = { window: {} };
    vm.runInNewContext(fs.readFileSync(file, 'utf8'), context);
    return JSON.parse(JSON.stringify(context.window.SUPABASE_CONFIG));
}

test('build gera somente os arquivos públicos usando variáveis do ambiente', (t) => {
    const dir = fixture(t);
    fs.writeFileSync(path.join(dir, '.env.local'), 'SUPABASE_URL=https://local.invalid\nSUPABASE_ANON_KEY=local\n');
    const result = run(dir, ['--build'], {
        SUPABASE_URL: 'https://projeto.invalid/',
        SUPABASE_ANON_KEY: 'chave-publica'
    });

    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(fs.readdirSync(path.join(dir, 'dist')).sort(),
        ['config.local.js', 'favicon.png', 'index.html', 'script.js', 'style.css']);
    assert.deepEqual(readConfig(path.join(dir, 'dist', 'config.local.js')), {
        url: 'https://projeto.invalid',
        anonKey: 'chave-publica'
    });
    const html = fs.readFileSync(path.join(dir, 'dist', 'index.html'), 'utf8');
    assert.match(html, /src="config\.local\.js"/);
    assert.match(html, /src="script\.js"/);
});

test('build falha quando falta uma variável, mesmo com .env.local presente', (t) => {
    const dir = fixture(t);
    fs.writeFileSync(path.join(dir, '.env.local'), 'SUPABASE_URL=https://local.invalid\nSUPABASE_ANON_KEY=local\n');
    const result = run(dir, ['--build'], { SUPABASE_URL: 'https://projeto.invalid' });

    assert.equal(result.status, 1);
    assert.match(result.stderr, /SUPABASE_URL e SUPABASE_ANON_KEY/);
    assert.equal(fs.existsSync(path.join(dir, 'dist', 'config.local.js')), false);
});

test('configuração local continua lendo .env.local', (t) => {
    const dir = fixture(t);
    fs.writeFileSync(path.join(dir, '.env.local'), 'SUPABASE_URL=https://local.invalid/\nSUPABASE_ANON_KEY=local\n');
    const result = run(dir, []);

    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(readConfig(path.join(dir, 'config.local.js')), {
        url: 'https://local.invalid',
        anonKey: 'local'
    });
});
