const clip = document.getElementById("clip");
const rating = document.getElementById("rating");
let choice = null;
const buttons = document.querySelectorAll("[data-score]");
const incomplete = document.getElementById("incomplete");
const selection = document.getElementById("selection");
const diagnostics = document.getElementById("diagnostics");
const nextbutton = document.getElementById("next-clip");
const save_status = document.getElementById("save-status");
let trialId = crypto.randomUUID();
const clips = [
    {id: "c01", model: "CosyVoice-Yue", tier: "Easy", sentenceID: "1_007", audiourl: "./audio/c01.wav"},
    {id: "c02", model: "Ming-TTS", tier: "Easy", sentenceID: "6_017", audiourl: "./audio/6_017.wav"},
];
let clipIndex = 0;
let currentClip = clips[clipIndex];
clip.src = currentClip.audiourl;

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
    uncheckDiagnostics();
    sendCompletedResponse();
})

diagnostics.addEventListener("change", sendCompletedResponse);

nextbutton.addEventListener("click", () => {
    clipIndex++;
    currentClip = clips[clipIndex];
    clip.src = currentClip.audiourl;
    trialId = crypto.randomUUID();
    choice = null;
    save_status.textContent = ""
    rating.hidden = true;
    uncheckDiagnostics();
    nextbutton.disabled = true;
})

function uncheckDiagnostics() {
    diagnostics.hidden = true;
    let chosen = diagnostics.querySelectorAll("input:checked");
    chosen.forEach(choice => {
        choice.checked = false;
    })
}

function getCompleteResponse() {
    if (choice === null) return null;
    if (choice.output_status === "incomplete") return choice;
    const pronunciation = diagnostics.querySelector(`input[name="pronunciation"]:checked`)?.value;
    const prosody = diagnostics.querySelector(`input[name="prosody"]:checked`)?.value;    
    if ((pronunciation === undefined) || (prosody === undefined)) return null;
    else return {...choice, pronunciation, prosody};
}

async function sendCompletedResponse() {
    nextbutton.disabled = true;
    const response = getCompleteResponse();
    if (response === null) {
        save_status.textContent = "";
        return;
    }
    const obj = {...response, trial_id: trialId, clip_id: currentClip.id};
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
    // Successful here
    save_status.textContent = "已儲存。"

    if (clipIndex + 1 < clips.length) nextbutton.disabled = false;

    console.log(retjson);
    // console.log(response);
    // console.log(reply.status);
}
