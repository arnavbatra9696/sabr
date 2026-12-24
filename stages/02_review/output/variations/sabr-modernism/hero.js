/* Adds the niche behind the hero's own headline and button. */
(function(){var h=document.getElementById('hero');if(!h)return;
  var d=document.createElement('div');d.className='lampHero';d.setAttribute('aria-hidden','true');
  d.innerHTML='<div class="niche"><div class="cord"></div><div class="shade"></div><div class="disc"></div><img alt="" src="https://i.scdn.co/image/ab67616d0000b273452b51615d40cb2c47d155f2"></div><div class="ledge"></div>';
  h.appendChild(d);var k=h.querySelector('.kick0');if(k)k.textContent='sabr सब्र'})();
