document.addEventListener('DOMContentLoaded', function() {
  const { jsPDF } = window.jspdf;
  let signatureData = null;
  let cropper = null;
  let currentImageElement = null;
  let adTextValue = "";
  let doodleData = null;
  let lockPassword = "";

  const imageInput = document.getElementById('imageInput');
  const imagePreview = document.getElementById('imagePreview');
  const shareBtn = document.getElementById('shareBtn');

  imageInput.addEventListener('change', previewImages);

  function previewImages() {
    let files = this.files;
    imagePreview.innerHTML = '';
    Array.from(files).forEach(file => {
      let img = document.createElement('img');
      img.src = URL.createObjectURL(file);
      img.style.cursor = 'pointer';
      img.onclick = () => selectImageForEditing(img, file);
      img.fileReference = file;
      imagePreview.appendChild(img);
    });
  }

  function selectImageForEditing(img, file) {
    currentImageElement = img;
    currentImageElement.fileReference = file;
    if (cropper) cropper.destroy();
    cropper = new Cropper(img, {
      aspectRatio: NaN,
      viewMode: 1,
      autoCrop: true,
    });
  }

  window.scanImage = function() {
    alert('Scan মোড: ক্যামেরা দিয়ে ছবি তুলে নিন বা ফাইল আপলোড করুন।');
  };
  window.cropImage = function() {
    if (!cropper) return alert('কোনো ছবি সিলেক্ট করুন এবং Crop মোড চালু করুন।');
    let canvas = cropper.getCroppedCanvas();
    if (!canvas) return;
    currentImageElement.src = canvas.toDataURL('image/jpeg');
    cropper.destroy();
    cropper = null;
  };
  window.rotateImage = function() {
    if (!cropper) return alert('Crop মোড চালু করুন!');
    cropper.rotate(90);
  };
  window.doodleImage = function() {
    let doodleDiv = document.createElement('div');
    doodleDiv.style.position = 'fixed';
    doodleDiv.style.left = '50%';
    doodleDiv.style.top = '50%';
    doodleDiv.style.transform = 'translate(-50%, -50%)';
    doodleDiv.style.background = '#fff';
    doodleDiv.style.zIndex = 1001;
    doodleDiv.style.padding = '10px';
    doodleDiv.style.border = '2px solid #1a1a1a';
    doodleDiv.innerHTML = `
      <canvas id="doodlePad" width="320" height="120" style="border:1px solid #222"></canvas><br/>
      <button id="saveDoodleBtn">Save</button>
      <button id="clearDoodleBtn">Clear</button>
      <button id="closeDoodleBtn">Close</button>
    `;
    document.body.appendChild(doodleDiv);
    let canvas = document.getElementById('doodlePad');
    let ctx = canvas.getContext('2d');
    let drawing = false;
    canvas.onmousedown = function(e){ drawing=true; ctx.beginPath(); ctx.moveTo(e.offsetX,e.offsetY);}
    canvas.onmousemove = function(e){ if(drawing){ctx.lineTo(e.offsetX,e.offsetY);ctx.stroke();}}
    canvas.onmouseup = function(){ drawing=false; }
    document.getElementById('saveDoodleBtn').onclick = function(){
      doodleData = canvas.toDataURL();
      alert('Doodle saved!');
      document.body.removeChild(doodleDiv);
    };
    document.getElementById('clearDoodleBtn').onclick = function(){ ctx.clearRect(0,0,canvas.width,canvas.height);}
    document.getElementById('closeDoodleBtn').onclick = function(){ document.body.removeChild(doodleDiv);}
  };

  window.addSignature = function() {
    let padDiv = document.createElement('div');
    padDiv.style.position = 'fixed';
    padDiv.style.left = '50%';
    padDiv.style.top = '50%';
    padDiv.style.transform = 'translate(-50%, -50%)';
    padDiv.style.background = '#fff';
    padDiv.style.padding = '10px';
    padDiv.style.border = '2px solid #000';
    padDiv.style.zIndex = 1000;
    padDiv.innerHTML = `
      <canvas id="signaturePad" width="350" height="150" style="border:1px solid #000"></canvas>
      <br/>
      <button id="saveSigBtn">Save</button>
      <button id="clearSigBtn">Clear</button>
      <button id="closeSigBtn">Close</button>
    `;
    document.body.appendChild(padDiv);
    let canvas = document.getElementById('signaturePad');
    let signaturePad = new SignaturePad(canvas);

    document.getElementById('saveSigBtn').onclick = () => {
      if (signaturePad.isEmpty()) {
        alert('সিগনেচার দিন!');
      } else {
        signatureData = signaturePad.toDataURL();
        alert('Signature saved!');
        document.body.removeChild(padDiv);
      }
    };
    document.getElementById('clearSigBtn').onclick = () => { signaturePad.clear(); };
    document.getElementById('closeSigBtn').onclick = () => { document.body.removeChild(padDiv); };
  };

  window.compressImage = function() {
    if (!currentImageElement || !currentImageElement.fileReference) return alert('কমপ্রেস করতে কোন ছবি সিলেক্ট করুন।');
    let file = currentImageElement.fileReference;
    if (!(file instanceof File || file instanceof Blob)) {
      alert('কমপ্রেস করতে সমস্যা হয়েছে: The first argument must be a File or Blob object');
      return;
    }
    new Compressor(file, {
      quality: 0.6,
      success(result) {
        currentImageElement.src = URL.createObjectURL(result);
        currentImageElement.fileReference = result;
        alert('ছবি কমপ্রেস হয়েছে।');
      },
      error(err) {
        alert('কমপ্রেস করতে সমস্যা হয়েছে: ' + err.message);
      },
    });
  };

  window.lockPDF = function() {
    lockPassword = prompt('পিডিএফ লক/পাসওয়ার্ড দিন (এন্ট্রি খালি রাখলে লক হবে না):', '');
    if (lockPassword) alert('পিডিএফ তৈরি হলে এই পাসওয়ার্ড দিয়ে খোলা যাবে (পূর্ণ এনক্রিপশনের জন্য jsPDF বা PDF-lib advanced integration দরকার)!');
    else alert('লক স্কিপ করা হলো।');
  };

  window.unlockPDF = function() {
    alert('Unlock: বানানো PDF unlock করার ফিচার browser-based নয়। PDF-lib বা cloud tools দিয়ে করতে পারবেন।');
  };

  window.addAdText = function() {
    adTextValue = prompt('পিডিএফের নিচে বা header-এ দেখানোর জন্য AD/Custom Text দিন:', '');
    if (!adTextValue) adTextValue = "";
  };

  // Interstitial Ad trigger function
  function showInterstitialAd() {
    // Real AdMob interstitials are for native (app), here simulate for web:
    alert('Interstitial Ad (Demo)\nAdMob Interstitial Ads ID: ca-app-pub-4771641224386967/3056578214\n\nবিজ্ঞাপন সম্পূর্ণ দেখতে অ্যাপ/ন্যাটিভ পরিবেশ লাগবে।');
  }

  window.createPDF = function() {
    let pdf = new jsPDF();
    const imgs = document.querySelectorAll('#imagePreview img');
    if (imgs.length === 0) { alert('কমপক্ষে একটি ছবি সিলেক্ট করুন।'); return; }

    imgs.forEach((img, i) => {
      pdf.addImage(img.src, 'JPEG', 10, 10, 180, 230);
      if (signatureData) pdf.addImage(signatureData, 'PNG', 125, 240, 55, 22);
      if (doodleData) pdf.addImage(doodleData, 'PNG', 60, 240, 55, 25);
      pdf.setFontSize(10);
      if (adTextValue) pdf.text(adTextValue, 10, 275);
      if (i < imgs.length - 1) pdf.addPage();
    });

    if (lockPassword) {
      alert('লক ফিচারের জন্য এনক্রিপশন সরাসরি দেওয়া হয়নি; cloud/pdf-lib দিয়ে নতুন PDF encrypt করতে হবে।');
    }

    pdf.save('images_to_pdf.pdf');
    showInterstitialAd(); // PDF create করার পরে interstitial ad সিমুলেটেড শো
    shareBtn.style.display = 'inline-block';
  };

  shareBtn.onclick = function() {
    alert('PDF ফাইল শেয়ারের জন্য Web Share API বা নিজে ডাউনলোড/কপি ব্যবহার করুন।');
  };
});
