export function destination(input: unknown) {
    if (typeof input !== 'string' || !/^\/(?:learn|practice|profile|admin)(?:[/?#]|$)/.test(input)) return '/learn'
    if (/[\\\x00-\x1f]/.test(input)) return '/learn'
    const url = new URL(input, 'https://local.invalid')
    return /^\/(?:learn|practice|profile|admin)(?:\/|$)/.test(url.pathname)
        ? url.pathname + url.search + url.hash
        : '/learn'
}
