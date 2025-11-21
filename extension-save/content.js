// Content script - runs in the context of web pages
console.log('Job Tracker Assistant content script loaded');

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getPageContent') {
    const content = getPageText();
    sendResponse({ content });
  }
  return true;
});

function getPageText() {
  const body = document.body;
  const clone = body.cloneNode(true);
  
  // Remove unwanted elements
  const unwanted = clone.querySelectorAll('script, style, noscript, iframe, [hidden]');
  unwanted.forEach(el => el.remove());
  
  let text = clone.innerText || clone.textContent;
  text = text.replace(/\s+/g, ' ').trim();
  
  return text.substring(0, 15000);
}
