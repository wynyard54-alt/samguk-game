// Layered ink landscape. A fixed seed keeps the ridges stable on resize.
function paintLandscape() {
    const canvas = document.querySelector('#landscape');
    const {width, height} = canvas;
    const c = canvas.getContext('2d');
    let seed = 317;
    function random() {
        seed = seed * 16807 % 2147483647;
        return seed / 2147483647;
    }
    const sky = c.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#cec9b4');
    sky.addColorStop(.39, '#fff2d6');
    sky.addColorStop(.65, '#9db0a6');
    sky.addColorStop(1, '#0d222b');
    c.fillStyle = sky;
    c.fillRect(0, 0, width, height);
    c.fillStyle = '#ce593e';
    c.beginPath();
    c.arc(1200, 244, 79, 0, 2*Math.PI);
    c.fill();

    function ridge(points, ink, fog, rough, trees) {
        function segment(x,y,end,h,scale) {
            if (end-x > 2) {
                const mid = (x+end)/2, level = (y+h)/2 + (random()-.5)*scale;
                segment(x,y,mid,level,scale*.6);
                segment(mid,level,end,h,scale*.6);
            } else {
                c.lineTo(x,y);
                if (trees && random() < .36) {
                    const size = random()*trees;
                    c.lineTo(x-3,y-size*.32);
                    c.lineTo(x-1,y-size*.28);
                    c.lineTo(x,y-size);
                    c.lineTo(x+3,y-size*.3);
                    c.lineTo(x+1,y);
                }
            }
        }
        const top = Math.min(...points.map(p=>p[1]));
        const wash = c.createLinearGradient(0,top,0,Math.max(...points.map(p=>p[1]))+90);
        wash.addColorStop(0, ink);
        wash.addColorStop(1, fog);
        c.fillStyle = wash;
        c.beginPath();
        c.moveTo(0,height);
        for(let i=1;i<points.length;i++) segment(...points[i-1], ...points[i], rough);
        c.lineTo(width,height);
        c.fill();
    }
    ridge([[0,240],[195,310],[334,231],[480,338],[830,430],[1060,337],[1160,279],[1250,312],[1460,182],[1600,260]],'#8f998f','#f9ecd2',64);
    ridge([[0,255],[222,320],[300,396],[415,349],[600,445],[810,465],[1090,390],[1220,310],[1350,370],[1600,223]],'#54777a','#e7e4cb',56,6);
    ridge([[0,314],[170,366],[340,448],[481,421],[750,524],[1000,492],[1250,402],[1410,345],[1600,358]],'#325661','#bfccc0',40,11);
    ridge([[0,340],[210,422],[480,551],[750,605],[1040,547],[1370,451],[1600,305]],'#153847','#789596',46,22);
    ridge([[0,450],[210,480],[600,685],[920,660],[1300,505],[1600,467]],'#102d39','#112732',38,30);
    c.fillStyle='#122833';
    for (const [x,y,s] of [[445,212,1],[407,225,.7],[464,192,.58],[390,243,.45],[493,204,.4]]) {
        c.save(); c.translate(x,y); c.scale(s,s);
        c.fill(new Path2D('M-19 -6 Q-7 -6 0 0 Q5 -8 16 -9 Q5 -5 0 4 Q-8 -3 -19 -6'));
        c.restore();
    }
    const paper=c.getImageData(0,0,width,height);
    for(let i=0;i<paper.data.length;i+=4) {
        const grain=(random()-.5)*18;
        for(let k=0;k<3;k++) paper.data[i+k]+=grain;
    }
    c.putImageData(paper,0,0);
}
paintLandscape();

const prologue = document.querySelector('#prologue');
const chapters = [...prologue.querySelectorAll('article')];
const nextChapter = document.querySelector('#next-chapter');
let chapter = 0;
let playback;
function showChapter(index) {
    clearTimeout(playback);
    if (index === chapters.length) {
        prologue.close();
        return;
    }
    chapter = index;
    chapters.forEach((part,i) => part.hidden = i !== index);
    prologue.querySelector('.capital').style.cssText = chapters[index].dataset.position;
    nextChapter.textContent = index === chapters.length-1 ? '세력 선택' : '다음 장';
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        playback = setTimeout(() => showChapter(index+1), 5200);
    }
}
document.querySelector('#watch').onclick = () => {
    prologue.showModal();
    showChapter(0);
};
nextChapter.onclick = () => showChapter(chapter+1);
prologue.onclose = () => clearTimeout(playback);
