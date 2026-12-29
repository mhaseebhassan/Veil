const setup=document.createElement('dialog')
setup.setAttribute('aria-label','Install Veil for Chrome')
setup.innerHTML = `<form method="dialog"><button class="dismiss" aria-label="Close">×</button></form>
<h2>Veil for Chrome</h2><ol><li>Download and unzip Veil on your computer.</li><li>Open <code>chrome://extensions</code> and enable Developer mode.</li><li>Click <strong>Load unpacked</strong> and select the folder containing manifest.json.</li><li>Reload ChatGPT, Gemini or Claude. Look for Mask beside the V.</li></ol>
<a class="download" href="Veil.zip" download="Veil.zip">Download extension ZIP</a>`
document.body.append(setup)
document.getElementById('install').onclick=()=>setup.showModal()
