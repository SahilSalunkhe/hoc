const menuToggle=document.querySelector('.menu-toggle');
const nav=document.querySelector('.nav-links');
menuToggle?.addEventListener('click',()=>{nav.classList.toggle('open');menuToggle.textContent=nav.classList.contains('open')?'×':'☰';});
nav?.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('open');menuToggle.textContent='☰';}));

const lightbox=document.querySelector('.lightbox');
const lightboxImage=lightbox?.querySelector('img');
function openPhoto(src,alt='HOC photograph'){if(!lightbox)return;lightboxImage.src=src;lightboxImage.alt=alt;lightbox.classList.add('open');lightbox.setAttribute('aria-hidden','false');}
function closeLightbox(){if(!lightbox)return;lightbox.classList.remove('open');lightbox.setAttribute('aria-hidden','true');if(lightboxImage)lightboxImage.src='';}
document.querySelector('.lightbox-close')?.addEventListener('click',closeLightbox);
lightbox?.addEventListener('click',e=>{if(e.target===lightbox)closeLightbox();});

const videoModal=document.querySelector('.video-modal');
const videoFrame=videoModal?.querySelector('iframe');
function openDriveVideo(url){if(!videoModal||!videoFrame)return;videoFrame.src=url;videoModal.classList.add('open');videoModal.setAttribute('aria-hidden','false');}
function closeVideo(){if(!videoModal)return;videoModal.classList.remove('open');videoModal.setAttribute('aria-hidden','true');if(videoFrame)videoFrame.src='';}
document.querySelector('.video-close')?.addEventListener('click',closeVideo);
videoModal?.addEventListener('click',e=>{if(e.target===videoModal)closeVideo();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeLightbox();closeVideo();}});

const revealObserver=('IntersectionObserver' in window)?new IntersectionObserver(entries=>{
 entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('visible');revealObserver.unobserve(entry.target);}});
},{threshold:.12}):null;
function observeReveals(root=document){root.querySelectorAll?.('.service-card,.photo-item,.video-card,.project-row,.done-card,.about-copy,.section-heading').forEach(el=>{
 if(revealObserver){el.classList.add('reveal');revealObserver.observe(el);}else el.classList.add('visible');
});}
observeReveals();
window.HOCGalleryUI={openPhoto,openDriveVideo,observeReveals};


// Horizontal "Works we've done" slider: supports mouse, touch and arrow controls.
(() => {
  const slider = document.getElementById('done-slider');
  const prev = document.getElementById('done-prev');
  const next = document.getElementById('done-next');
  if (!slider) return;
  const scrollAmount = () => Math.max(slider.clientWidth * 0.82, 240);
  prev?.addEventListener('click', () => slider.scrollBy({left: -scrollAmount(), behavior: 'smooth'}));
  next?.addEventListener('click', () => slider.scrollBy({left: scrollAmount(), behavior: 'smooth'}));
})();
