const methodCards = Array.from(document.querySelectorAll('.method-card'));
const sections = Array.from(document.querySelectorAll('.form-section'));
const statusText = document.querySelector('.status-text');

methodCards.forEach(card => {
  card.addEventListener('click', () => {
    methodCards.forEach(item => item.classList.remove('selected'));
    card.classList.add('selected');
    const method = card.dataset.method;
    sections.forEach(section => {
      section.classList.toggle('hidden', section.dataset.section !== method);
    });
    statusText.textContent = 'You selected ' + card.querySelector('strong').textContent + '.';
  });
});

const payButton = document.getElementById('payButton');
payButton.addEventListener('click', () => {
  statusText.textContent = 'This is a visual demo only; no real payment is processed.';
});
