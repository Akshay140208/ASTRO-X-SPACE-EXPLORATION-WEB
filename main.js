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