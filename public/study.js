const clip = document.getElementById("clip");
const rating = document.getElementById("rating");
let choice = null;
const buttons = document.querySelectorAll("[data-score]");
const incomplete = document.getElementById("incomplete");
const selection = document.getElementById("selection");
const diagnostics = document.getElementById("diagnostics");

clip.addEventListener("ended", () => {
    rating.hidden = false;
})

buttons.forEach(button => {
    button.addEventListener("click", () => {
        let score = Number(button.dataset.score);
        choice = { output_status: "complete", mos: score };
        selection.textContent = `已選${score}分`;
        diagnostics.hidden = false;
        console.log(getCompleteResponse())
    })
    
});

incomplete.addEventListener("click", () => {
    choice = { output_status: "incomplete" };
    selection.textContent = `已選錄音唔完整`;
    diagnostics.hidden = true;
    let chosen = diagnostics.querySelectorAll("input:checked");
    chosen.forEach(choice => {
        choice.checked = false;
    })
    console.log(getCompleteResponse())
})

function getCompleteResponse() {
    if (choice === null) return null;
    if (choice.output_status === "incomplete") return choice;
    const pronunciation = diagnostics.querySelector(`input[name="pronunciation"]:checked`)?.value;
    const prosody = diagnostics.querySelector(`input[name="prosody"]:checked`)?.value;    
    if ((pronunciation === undefined) || (prosody === undefined)) return null;
    else return {...choice, pronunciation, prosody};
}

function sendCompletedResponse() {
    response = getCompleteResponse();
    if (response === null) return;
    console.log(response);
}
