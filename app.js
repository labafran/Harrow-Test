const suits = ["Hammers", "Keys", "Crowns", "Shields", "Books", "Stars"];
el.innerHTML=`
<div class="card-face card-front">
<div class="card-title font-bold">${c.name}${inverted? ' (invertida)':''}</div>
<div class="card-meaning text-sm mt-2 text-gray-600">${inverted? c.reversed : c.meaning}</div>
</div>
<div class="card-face card-back"></div>
`;
el.addEventListener('click',()=>{
el.classList.toggle('face-up');
});
grid.appendChild(el);
});
}


const categorySelect = document.getElementById('categorySelect');
const shuffleArea = document.getElementById('shuffleArea');
const spreadArea = document.getElementById('spreadArea');
const grid = document.getElementById('grid');
const chosenSuitEl = document.getElementById('chosenSuit');
const resetBtn = document.getElementById('resetBtn');


function startShuffle(suit){
categorySelect.classList.add('hidden');
shuffleArea.classList.remove('hidden');
spreadArea.classList.add('hidden');
createStack(7);
animateShuffle(()=>{
setTimeout(()=>{
showSpread(suit);
},400);
});
}


function showSpread(suit){
shuffleArea.classList.add('hidden');
spreadArea.classList.remove('hidden');
chosenSuitEl.textContent=suit;
const suitCards = CARDS.filter(c=>c.suit===suit);
const drawn = gsap.utils.shuffle(suitCards).slice(0,9);
renderGrid(drawn);
}


function reset(){
categorySelect.classList.remove('hidden');
shuffleArea.classList.add('hidden');
spreadArea.classList.add('hidden');
}


// eventos de categoría
const suitBtns = document.querySelectorAll('.suit-btn');
suitBtns.forEach(btn=>{
btn.addEventListener('click',()=>{
const suit = btn.dataset.suit;
startShuffle(suit);
});
});


resetBtn.addEventListener('click', reset);


let CARDS = [];
fetch('cards.json')
  .then(res => res.json())
  .then(data => {
    CARDS = data;
    console.log("Cartas cargadas:", CARDS.length);
  });

// init
reset();
