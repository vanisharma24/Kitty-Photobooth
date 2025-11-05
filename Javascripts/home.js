

// Corrected photobooth frame paths (they live in a folder named "animated-photobooth")
const PHOTOBOOTH_FRAMES = [
    '../Assets/homepage/animated-photobooth/1.png',
    '../Assets/homepage/animated-photobooth/2.png',
    '../Assets/homepage/animated-photobooth/3.png',
];

const PHOTOBOOTH_FRAME_INTERVAL = 200;


const selectButton = document.getElementById('select-button');
const photoboothE1 = document.querySelector('.photobooth-mock');
const cameraBtn = document.getElementById('menu-camera-button');
const uploadBtn = document.getElementById('menu-upload-button');
const logoE1 = document.getElementById('logo');


//main photobooth animation
const loadedFrames = PHOTOBOOTH_FRAMES.map(src => {
    const img = new Image();
    img.src = src;
    img.onerror = () => console.warn('Failed to load photobooth frame:', src);
    return img;
});

let currentFrame = 0;
let direction = 1;
let lastFrameTime = 0;

function animatePhotobooth(timestamp) {
    if (!photoboothE1) return;

    if (timestamp - lastFrameTime >= PHOTOBOOTH_FRAME_INTERVAL) {
        const frame = loadedFrames[currentFrame];
        if (frame && frame.complete) {
            photoboothE1.style.backgroundImage = `url('${frame.src}')`;
            photoboothE1.style.transition = 'opacity 10s';
            photoboothE1.style.opacity = 1;

            currentFrame += direction;
            if (currentFrame === 0 || currentFrame === loadedFrames.length -1){
                direction *= -1;
            }
            lastFrameTime = timestamp;
        }
    } 
    requestAnimationFrame(animatePhotobooth);
}

requestAnimationFrame(animatePhotobooth);

function addSafeNavigation(button, url, id){
    if (!button) return;

    button.addEventListener('click', e =>{
        if (typeof  gtag === 'function'){
            gtag('event', 'button_click',{
                button_id: id || button.id || 'no-id',
            });
            console.log('GA event sent:', id || button.id);
        }
        e.preventDefault();
        setTimeout(()=> (window.location.href = url), 100);
    });
}


addSafeNavigation(selectButton, 'menu.html');
addSafeNavigation(cameraBtn, 'camera.html');
addSafeNavigation(uploadBtn, 'upload.html');
addSafeNavigation(logoE1, 'index.html', 'logo');