/**
 * Normaliza texto de fonte (CSS, JS, Handlebars) para asserções de conteúdo que não dependem da formatação do disco.
 *
 * Só some o que não tem significado nessas linguagens: quebras e espaços em volta de ( [ { , ; e antes de ) ] } e a
 * vírgula final antes de um fechamento. Aspas duplas viram simples nos dois lados (o formatador troca o estilo). Mantém
 * o espaço entre dois tokens (o combinador descendente "a b") e o espaço depois de ")" (por exemplo ") :is("). Assim um
 * snippet que casava com a formatação antiga continua casando com a nova, e uma troca de valor, de seletor ou de ordem
 * continua falhando.
 */
export function norm(text) {
    return String(text)
        .replace(/\r\n?/g, '\n')
        .replace(/"/g, "'")
        .replace(/\s+/g, ' ')
        .replace(/\s*([([{,;])\s*/g, '$1')
        .replace(/\s*([)\]}])/g, '$1')
        .replace(/,(?=[)\]}])/g, '')
        .trim();
}

/** Verdadeiro quando `snippet` aparece em `text` depois de normalizar os dois lados. */
export function hasNorm(text, snippet) {
    return norm(text).includes(norm(snippet));
}
