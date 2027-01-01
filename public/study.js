const clip = document.getElementById("clip");
const rating = document.getElementById("rating");
let choice = null;
const buttons = document.querySelectorAll("[data-score]");
const incomplete = document.getElementById("incomplete");
const selection = document.getElementById("selection");
const diagnostics = document.getElementById("diagnostics");
const trialId = crypto.randomUUID();
const clipID = "c01";

clip.addEventListener("ended", () => {
    rating.hidden = false;
})

buttons.forEach(button => {
    button.addEventListener("click", () => {
        let score = Number(button.dataset.score);
        choice = { output_status: "complete", mos: score };
        selection.textContent = `已選${score}分`;
        diagnostics.hidden = false;
        sendCompletedResponse();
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
    sendCompletedResponse();
})

diagnostics.addEventListener("change", sendCompletedResponse);

function getCompleteResponse() {
    if (choice === null) return null;
    if (choice.output_status === "incomplete") return choice;
    const pronunciation = diagnostics.querySelector(`input[name="pronunciation"]:checked`)?.value;
    const prosody = diagnostics.querySelector(`input[name="prosody"]:checked`)?.value;    
    if ((pronunciation === undefined) || (prosody === undefined)) return null;
    else return {...choice, pronunciation, prosody};
}

async function sendCompletedResponse() {
    const save_status = document.getElementById("save-status");
    const response = getCompleteResponse();
    if (response === null) {
        save_status.textContent = "";
        return;
    }
    const obj = {...response, trial_id: trialId, clip_id: clipID};
    const reply = await fetch("/api/responses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(obj)
    });

    let retjson = await reply.json();
    if (!reply.ok) {
        save_status.textContent = "未能儲存，請重試。"
        console.log("Validation error:", retjson.detail);
        return;
    }
    save_status.textContent = "已儲存。"

    console.log(retjson);
    // console.log(response);
    // console.log(reply.status);
}
