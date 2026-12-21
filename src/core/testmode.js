// Test mode (?test in the URL): a local sandbox. Some things open up so you
// can look around (every water, every room), without being written to the save.
export const TEST = typeof location !== 'undefined' && new URLSearchParams(location.search).has('test');
