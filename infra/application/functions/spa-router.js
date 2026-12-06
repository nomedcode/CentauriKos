// CloudFront Function (viewer request), attached to the frontend (default) behavior only.
// Client-side routes like /console/owner/properties have no file in S3: serve index.html for them.
// Paths with a file extension (assets) pass through; /api/* and /uploads/* never reach this function.
function handler(event) {
  var request = event.request
  var lastSegment = request.uri.split('/').pop()
  if (lastSegment.indexOf('.') === -1) {
    request.uri = '/index.html'
  }
  return request
}
