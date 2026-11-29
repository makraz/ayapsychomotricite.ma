// Worker entry: 301 www → apex (path and query kept), everything else is the static site in dist/.
// run_worker_first (wrangler.jsonc) makes www requests reach this code even for existing assets.
export default {
  fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname === 'www.ayapsychomotricite.ma') {
      url.hostname = 'ayapsychomotricite.ma';
      url.protocol = 'https:';
      url.port = '';
      return Response.redirect(url.toString(), 301);
    }
    return env.ASSETS.fetch(request);
  },
};
