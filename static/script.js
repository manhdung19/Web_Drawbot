const video = document.getElementById('video');
const canvas = document.getElementById('canvas');
const captureBtn = document.getElementById('capture-btn');
const downloadBtn = document.getElementById('download-btn');
const retryBtn = document.getElementById('retry-btn');
const svgResult = document.getElementById('svg-result');
const loader = document.getElementById('loader');
const placeholderText = document.getElementById('placeholder-text');
const statusText = document.getElementById('status-text');

const uploadTriggerBtn = document.getElementById('upload-trigger-btn');
const fileInput = document.getElementById('file-input');
const uploadPreview = document.getElementById('upload-preview');
const confirmBtn = document.getElementById('confirm-btn');
const cancelUploadBtn = document.getElementById('cancel-upload-btn');

let stream;
let uploadImageObj = null;
let imgPos = { x: 0, y: 0, scale: 1 };
let isDragging = false;
let startPos = { x: 0, y: 0 };

// Initialize Camera
async function initCamera() {
    try {
        stream = await navigator.mediaDevices.getUserMedia({
            video: {
                width: { ideal: 640 },
                height: { ideal: 480 },
                facingMode: 'user'
            }
        });
        video.srcObject = stream;
    } catch (err) {
        console.error("Error accessing camera: ", err);
        statusText.innerText = "Error: Camera access denied or not found.";
    }
}

// Common Process Function
async function processImageData(imageData) {
    // UI state
    captureBtn.disabled = true;
    confirmBtn.disabled = true;
    uploadTriggerBtn.disabled = true;
    loader.classList.remove('hidden');
    placeholderText.classList.add('hidden');
    svgResult.innerHTML = '';
    statusText.innerText = "Processing sketch with ONNX model...";

    try {
        const response = await fetch('/upload', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ image: imageData })
        });

        const result = await response.json();

        if (result.svg || result.image) {
            if (result.svg) {
                svgResult.innerHTML = result.svg;
                statusText.innerText = `Done! Created ${result.path_count} vector paths.`;
            } else {
                svgResult.innerHTML = `<img src="${result.image}" style="width: 100%; height: 100%; object-fit: contain;">`;
                statusText.innerText = `Done! Sketch generated as PNG.`;
            }

            downloadBtn.classList.remove('hidden');
            retryBtn.classList.remove('hidden');

            // Setup download
            downloadBtn.onclick = () => {
                const a = document.createElement('a');
                if (result.svg) {
                    const blob = new Blob([result.svg], { type: 'image/svg+xml' });
                    a.href = URL.createObjectURL(blob);
                    a.download = 'sketch.svg';
                } else {
                    a.href = result.image;
                    a.download = 'sketch.png';
                }
                a.click();
            };
        } else {
            statusText.innerText = "Error: " + (result.error || "Unknown error");
        }
    } catch (err) {
        console.error(err);
        statusText.innerText = "Error communicating with server.";
    } finally {
        loader.classList.remove('hidden'); // Keep loader hidden? No, hide it
        loader.classList.add('hidden');
        captureBtn.disabled = false;
        confirmBtn.disabled = false;
        uploadTriggerBtn.disabled = false;
    }
}

// Capture Image from Camera
captureBtn.addEventListener('click', async () => {
    const context = canvas.getContext('2d');
    const videoWidth = video.videoWidth;
    const videoHeight = video.videoHeight;

    const vScale = Math.max(400 / videoWidth, 400 / videoHeight);
    const cropX = (videoWidth / 2) - (150 / vScale);
    const cropY = (videoHeight / 2) - (150 / vScale);
    const cropSize = 300 / vScale;

    context.save();
    context.scale(-1, 1);
    context.drawImage(video, cropX, cropY, cropSize, cropSize, -300, 0, 300, 300);
    context.restore();

    const imageData = canvas.toDataURL('image/png');
    await processImageData(imageData);
});

// Upload Trigger
uploadTriggerBtn.addEventListener('click', () => {
    fileInput.click();
});

fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
        uploadImageObj = new Image();
        uploadImageObj.onload = () => {
            // Setup dragging UI
            video.classList.add('hidden');
            captureBtn.classList.add('hidden');
            uploadPreview.classList.remove('hidden');
            confirmBtn.classList.remove('hidden');
            cancelUploadBtn.classList.remove('hidden');

            uploadPreview.src = event.target.result;

            // Initial positioning: Fit image so it covers the 400x400 area
            const scale = Math.max(400 / uploadImageObj.width, 400 / uploadImageObj.height);
            imgPos = {
                x: (400 - uploadImageObj.width * scale) / 2,
                y: (400 - uploadImageObj.height * scale) / 2,
                scale: scale
            };
            updatePreviewStyle();
            statusText.innerText = "Drag the image to align the 300x300 region.";
        };
        uploadImageObj.src = event.target.result;
    };
    reader.readAsDataURL(file);
});

function updatePreviewStyle() {
    uploadPreview.style.width = (uploadImageObj.width * imgPos.scale) + 'px';
    uploadPreview.style.height = (uploadImageObj.height * imgPos.scale) + 'px';
    uploadPreview.style.left = imgPos.x + 'px';
    uploadPreview.style.top = imgPos.y + 'px';
}

// Dragging Logic
uploadPreview.addEventListener('mousedown', (e) => {
    isDragging = true;
    startPos = { x: e.clientX - imgPos.x, y: e.clientY - imgPos.y };
});

window.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    imgPos.x = e.clientX - startPos.x;
    imgPos.y = e.clientY - startPos.y;
    updatePreviewStyle();
});

window.addEventListener('mouseup', () => {
    isDragging = false;
});

// Process Uploaded Selection
confirmBtn.addEventListener('click', async () => {
    const context = canvas.getContext('2d');

    // The 300x300 crop region is centered in the 400x400 container
    // Container coordinates of crop: (50, 50) to (350, 350)

    // We need to map container (50, 50) to the underlying image pixels
    const cropXInContainer = 50;
    const cropYInContainer = 50;

    const imageX = (cropXInContainer - imgPos.x) / imgPos.scale;
    const imageY = (cropYInContainer - imgPos.y) / imgPos.scale;
    const imageSize = 300 / imgPos.scale;

    context.clearRect(0, 0, 300, 300);
    context.drawImage(uploadImageObj, imageX, imageY, imageSize, imageSize, 0, 0, 300, 300);

    const imageData = canvas.toDataURL('image/png');
    await processImageData(imageData);
});

cancelUploadBtn.addEventListener('click', () => {
    resetToCamera();
});

function resetToCamera() {
    video.classList.remove('hidden');
    captureBtn.classList.remove('hidden');
    uploadPreview.classList.add('hidden');
    confirmBtn.classList.add('hidden');
    cancelUploadBtn.classList.add('hidden');
    uploadImageObj = null;
    statusText.innerText = "";
    fileInput.value = "";
}

retryBtn.addEventListener('click', () => {
    svgResult.innerHTML = '';
    placeholderText.classList.remove('hidden');
    downloadBtn.classList.add('hidden');
    retryBtn.classList.add('hidden');
    statusText.innerText = '';
    if (uploadImageObj) {
        statusText.innerText = "Drag the image to align the 300x300 region.";
    }
});

initCamera();
