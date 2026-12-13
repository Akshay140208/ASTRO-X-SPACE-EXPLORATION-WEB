const canvas = document.getElementById('starfield');

if (canvas) {
    const ctx = canvas.getContext('2d');
    let stars = [];

    function resize() {
        canvas.width = innerWidth;
        canvas.height = innerHeight;
        stars = Array.from({ length: 150 }, () => ({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            r: Math.random() * 1.5 + .2,
            s: Math.random() * .35 + .08,
            a: Math.random()
        }));
    }

    function draw() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        for (const p of stars) {
            p.y += p.s;
            if (p.y > canvas.height) {
                p.y = 0;
                p.x = Math.random() * canvas.width;
            }
            p.a += .01;
            ctx.globalAlpha = .35 + Math.abs(Math.sin(p.a)) * .65;
            ctx.fillStyle = '#dff8ff';
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fill();
        }

        requestAnimationFrame(draw);
    }

    addEventListener('resize', resize);
    resize();
    draw();
}

const menu = document.querySelector('.menu');

if (menu) {
    menu.addEventListener('click', () =>
        document.querySelector('nav').classList.toggle('open')
    );
}

// --- Custom Exploration Order ---
// Rearrange the lines below to change the order of pages
const tourOrder = [
    { file: 'space.html', title: 'What is Space?' },
    { file: 'universe.html', title: 'The Universe' },
    { file: 'solar-system.html', title: 'Solar System' },
    { file: 'sun.html', title: 'The Sun' },
    { file: 'mercury.html', title: 'Mercury' },
    { file: 'venus.html', title: 'Venus' },
    { file: 'earth.html', title: 'Earth' },
    { file: 'mars.html', title: 'Mars' },
    { file: 'jupiter.html', title: 'Jupiter' },
    { file: 'saturn.html', title: 'Saturn' },
    { file: 'uranus.html', title: 'Uranus' },
    { file: 'neptune.html', title: 'Neptune' },
    { file: 'moon.html', title: 'The Moon' },
    { file: 'stars.html', title: 'Stars' },
    { file: 'constellations.html', title: 'Constellations' },
    { file: 'galaxies.html', title: 'Galaxies' },
    { file: 'milky-way.html', title: 'Milky Way' },
    { file: 'nebulae.html', title: 'Nebulae' },
    { file: 'black-holes.html', title: 'Black Holes' },
    { file: 'supernovae.html', title: 'Supernovae' },
    { file: 'asteroids.html', title: 'Asteroids' },
    { file: 'comets.html', title: 'Comets' },
    { file: 'meteors.html', title: 'Meteors' },
    { file: 'satellites.html', title: 'Satellites' },
    { file: 'astronauts.html', title: 'Astronauts' },
    { file: 'missions.html', title: 'Space Missions' }
];

const currentPage = window.location.pathname.split('/').pop() || 'index.html';

// Updates the "Start exploring" button ONLY on index.html
if (currentPage === 'index.html') {
    const startBtn = document.querySelector('.hero .btn');
    if (startBtn && tourOrder.length > 0) {
        startBtn.href = tourOrder[0].file;
    }
}

// Updates the bottom-right "Next →" button on every topic page
const currentIndex = tourOrder.findIndex(item => item.file === currentPage);
const nextLink = document.querySelector('.pager a:last-child');

if (currentIndex !== -1 && nextLink) {
    const nextItem = tourOrder[currentIndex + 1];
    if (nextItem) {
        nextLink.href = nextItem.file;
        nextLink.textContent = `Next: ${nextItem.title} →`;
    } else {
        nextLink.href = 'index.html';
        nextLink.textContent = 'Back to Home →';
    }
}
