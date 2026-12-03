// Preserve links to Scalar sections that were previously served at the homepage.
if (/^#(?:tag\/|operation\/|model\/|description\/|introduction(?:\/|$)|servers(?:\/|$)|authentication(?:\/|$))/.test(location.hash)) {
  location.replace(`./api.html${location.hash}`);
}
