// Gallery fallback: if the 3D canvas is missing once the page has loaded (network down, module refused,
// no WebGL), show the list of works instead of an empty wall.
window.addEventListener('load', () => {
    const stage = document.querySelector('.galerie-stage');
    if (!stage || stage.querySelector('canvas')) return;
    document.querySelector('.galerie-fallback').hidden = false;
    const loading = document.querySelector('.galerie-loading');
    if (loading) loading.hidden = true;
    const bar = document.querySelector('.galerie-bar');
    if (bar) bar.hidden = true;
});
