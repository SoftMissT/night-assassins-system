import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    formatChildError,
    isChildCommandError,
    runWithNpxRetry,
} from '../tools/check-packs.mjs';

function makeFakeChildError({ status = 1, signal = null, stderr = '', stdout = '', message = 'Command failed' } = {}) {
    const err = new Error(message);
    err.status = status;
    err.signal = signal;
    err.stderr = stderr;
    err.stdout = stdout;
    return err;
}

function makeFakeLogger() {
    const warnings = [];
    const errors = [];
    return {
        warnings,
        errors,
        warn(msg) {
            warnings.push(msg);
        },
        error(msg) {
            errors.push(msg);
        },
    };
}

test('runWithNpxRetry: sucesso na 1ª tentativa sem repetir', () => {
    const logger = makeFakeLogger();
    let calls = 0;
    const result = runWithNpxRetry(
        () => {
            calls += 1;
            return 'ok';
        },
        { logger }
    );
    assert.equal(result, 'ok');
    assert.equal(calls, 1);
    assert.equal(logger.warnings.length, 0);
    assert.equal(logger.errors.length, 0);
});

test('runWithNpxRetry: falha transitória do npx recuperada na 2ª tentativa', () => {
    const logger = makeFakeLogger();
    let calls = 0;
    const result = runWithNpxRetry(
        () => {
            calls += 1;
            if (calls === 1) {
                throw makeFakeChildError({
                    status: 1,
                    stderr: 'npm ERR! cb() never called!',
                });
            }
            return 'desempacotado';
        },
        { logger }
    );
    assert.equal(result, 'desempacotado');
    assert.equal(calls, 2);
    assert.equal(logger.warnings.length, 1);
    assert.equal(logger.errors.length, 0);
});

test('runWithNpxRetry: falha transitória do npx recuperada na 3ª tentativa (limite de 2 repetições)', () => {
    const logger = makeFakeLogger();
    let calls = 0;
    const result = runWithNpxRetry(
        () => {
            calls += 1;
            if (calls < 3) {
                throw makeFakeChildError({
                    status: 134,
                    stderr: 'npx crash intermitente',
                    stdout: 'unpacking...',
                });
            }
            return 'recuperado';
        },
        { logger }
    );
    assert.equal(result, 'recuperado');
    assert.equal(calls, 3);
    assert.equal(logger.warnings.length, 2);
    assert.equal(logger.errors.length, 0);
});

test('runWithNpxRetry: esgota após 2 repetições (3 tentativas) e imprime a causa', () => {
    const logger = makeFakeLogger();
    let calls = 0;
    assert.throws(
        () =>
            runWithNpxRetry(
                () => {
                    calls += 1;
                    throw makeFakeChildError({
                        status: 7,
                        stderr: 'ENOENT: lockfile crash',
                        stdout: 'parcial stdout',
                    });
                },
                { logger }
            ),
        (err) => err.status === 7
    );
    assert.equal(calls, 3);
    assert.equal(logger.warnings.length, 2);
    assert.equal(logger.errors.length, 1);
    assert.match(logger.errors[0], /3 tentativas/);
    assert.match(logger.errors[0], /código de saída 7/);
    assert.match(logger.errors[0], /ENOENT: lockfile crash/);
    assert.match(logger.errors[0], /parcial stdout/);
});

test('runWithNpxRetry: não repete quando o erro não vem de comando filho/npx', () => {
    const logger = makeFakeLogger();
    let calls = 0;
    assert.throws(
        () =>
            runWithNpxRetry(
                () => {
                    calls += 1;
                    throw new Error('divergência real de pack');
                },
                { logger }
            ),
        /divergência real de pack/
    );
    assert.equal(calls, 1);
    assert.equal(logger.warnings.length, 0);
    assert.equal(logger.errors.length, 0);
});

test('isChildCommandError e formatChildError identificam e formatam falhas do processo filho', () => {
    assert.equal(isChildCommandError(new Error('erro lógico')), false);
    assert.equal(isChildCommandError(makeFakeChildError({ status: 2 })), true);
    assert.equal(isChildCommandError({ signal: 'SIGKILL' }), true);

    const formatted = formatChildError({
        status: 1,
        signal: 'SIGTERM',
        stderr: Buffer.from('falha no stderr\n', 'utf8'),
        stdout: 'saida stdout',
    });
    assert.match(formatted, /código de saída 1/);
    assert.match(formatted, /sinal SIGTERM/);
    assert.match(formatted, /stderr: falha no stderr/);
    assert.match(formatted, /stdout: saida stdout/);
});
