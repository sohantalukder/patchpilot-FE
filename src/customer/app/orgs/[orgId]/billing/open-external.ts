/** Sends the browser to a Paddle page (checkout, portal, invoice). Its own module so tests can stand in for navigation. */
export function openExternal(url: string) {
  window.location.assign(url);
}
