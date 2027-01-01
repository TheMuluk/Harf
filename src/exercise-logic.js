/* Exercise logic only; intentionally independent of the DOM and UI. */
function formNameOptions(correct, letters, shuffleList) {
  const distractors = shuffleList(letters.filter(letter => letter.id !== correct.id)).slice(0, 3);
  if (distractors.length !== 3) throw new Error('Für eine Vierfachauswahl werden mindestens vier Buchstaben benötigt.');
  return shuffleList([correct, ...distractors]).map(letter => ({ id: letter.id, label: letter.name }));
}
