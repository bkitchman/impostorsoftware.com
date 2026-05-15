// cloudfront-function-rewrite.js
// CloudFront Function (viewer-request) for impostorsoftware.com.
//
// Why this exists: the share URL `https://impostorsoftware.com/p/<uuid>`
// needs to serve the static fallback page at `/p/index.html` so the
// JS there can read the UUID from `window.location.pathname` and
// fetch the playlist. CloudFront/S3 doesn't do directory-style
// "serve index.html" rewrites for nested paths by default — without
// this function, the request 404s (or falls through to the root
// site).
//
// The function rewrites the request URI in-place. The browser still
// sees `/p/<uuid>` in the address bar (the response is the
// `/p/index.html` body, but the URL is unchanged), which is exactly
// what the JS needs to extract the UUID.
//
// ── Deploy ───────────────────────────────────────────────────────
// 1. AWS Console → CloudFront → Functions → Create function
//    - Name: `socialsound-shared-playlist-rewrite`
//    - Runtime: cloudfront-js-2.0
//    - Paste this file's contents
// 2. Test → Save → Publish
// 3. Attach to the impostorsoftware.com distribution:
//    - Behaviors → Default (or the one matching `/p/*`)
//    - Function associations → Viewer Request → select this function
// 4. Save and wait ~1–2 min for the distribution to sync
//
// ── Test ─────────────────────────────────────────────────────────
// curl -I https://impostorsoftware.com/p/test-uuid
//   → 200 OK with the index.html body. View the response — it
//     should contain "Loading playlist…", not the home page.

function handler(event) {
    var request = event.request;
    var uri = request.uri;

    // Only rewrite `/p/<anything-without-a-slash>` — leaves
    // `/p/index.html` untouched (already a real file) and avoids
    // breaking nested static assets like `/p/something.png`.
    var match = uri.match(/^\/p\/([^\/]+)$/);
    if (match) {
        // The original `/p/<uuid>` URL stays in the browser; only
        // the origin lookup is redirected to the static index file.
        request.uri = '/p/index.html';
    }

    return request;
}
