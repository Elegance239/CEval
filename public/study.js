const clip = document.getElementById("clip");
const rating = document.getElementById("rating");
let choice = null;
const buttons = document.querySelectorAll("[data-score]");
const incomplete = document.getElementById("incomplete");
const selection = document.getElementById("selection");
const diagnostics = document.getElementById("diagnostics");
const nextbutton = document.getElementById("next-clip");
const save_status = document.getElementById("save-status");
const prosody_details = document.getElementById("prosody-details")
const transcript = document.getElementById("transcript")

const pronunciation_template = document.getElementById("pronunciation-template")
const pronunciation_annotations = document.getElementById("pronunciation-annotations")

let trialId = crypto.randomUUID();
// const clips = [
//     {id: "c01", model: "CosyVoice-Yue", tier: "Easy", sentenceID: "1_007", audiourl: "./audio/c01.wav"},
//     {id: "c02", model: "Ming-TTS", tier: "Easy", sentenceID: "6_017", audiourl: "./audio/6_017.wav"},
// ];
let clips = [];
let clipIndex = 0;
let currentClip;
// clip.src = currentClip.audiourl;


function showClip() {
    clip.src = currentClip.audioUrl;
    transcript.textContent = currentClip.transcript;
}

async function loadClips() {
    reply = await fetch("/api/clips", {method: "POST"})
    if (!reply.ok) {
        console.log(reply.status);
        console.log("bruh");
        return;
    }
    clips = await reply.json();
    if (clips.length === 0) {
        console.log("No more clips");
        return;
    }
    currentClip = clips[0];
    showClip();

}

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

diagnostics.addEventListener("change", (event) => {
    if (event.target.name === "prosody") {
        if (event.target.value === "yes") prosody_details.hidden = false;
        else {
            prosody_details.hidden = true;
            const checkedboxes = prosody_details.querySelectorAll("input:checked");
            checkedboxes.forEach(box => {
                box.checked = false;
            })
        }

    }

    if (event.target.name === "pronunciation") {
        if (event.target.value === "yes") showSelectableTranscript();
        else {
            transcript.textContent = currentClip.transcript;
            pronunciation_annotations.textContent = "";
        }
    }
    sendCompletedResponse();
});

nextbutton.addEventListener("click", () => {
    trialId = crypto.randomUUID();
    choice = null;
    save_status.textContent = ""
    rating.hidden = true;
    uncheckDiagnostics();
    nextbutton.disabled = true;
    loadClips();
})

function uncheckDiagnostics() {
    diagnostics.hidden = true;
    pronunciation_annotations.textContent = "";
    let chosen = diagnostics.querySelectorAll("input:checked");
    chosen.forEach(choice => {
        choice.checked = false;
    })
}

function getCompleteResponse() {
    // Basic Existence Checks
    if (choice === null) return null;
    if (choice.output_status === "incomplete") return choice;
    const pronunciation = diagnostics.querySelector(`input[name="pronunciation"]:checked`)?.value;
    const prosody = diagnostics.querySelector(`input[name="prosody"]:checked`)?.value;

    // Detailed Prosodic Error Type Checks
    const prosodicErrors = [];
    if (prosody === "yes") {
        const checked = prosody_details.querySelectorAll('input[name="prosody_error"]:checked');
        checked.forEach(box => {
            prosodicErrors.push(box.value)
        });

        if (prosodicErrors.length === 0) return null;
    }

    // Detailed Pronunciation Error Type Checks
    const pronunciationErrors = [];

    if (pronunciation === "yes") {
        const selectedCharacters = pronunciation_annotations.querySelectorAll("[data-position]");
        if (selectedCharacters.length === 0) return null;

        let hasUnlabeledCharacter = false;

        selectedCharacters.forEach(details => {
            const types = [];

            details.querySelectorAll("input:checked").forEach(box => {
                types.push(box.value);
            });

            if (types.length === 0) {
                hasUnlabeledCharacter = true;
                return;
            }

            pronunciationErrors.push({
                position: Number(details.dataset.position),
                types
            });
        });

        if (hasUnlabeledCharacter) return null;
    }

    if ((pronunciation === undefined) || (prosody === undefined)) return null;
    else return { ...choice, pronunciation, prosody, prosody_errors: prosodicErrors, pronunciation_errors: pronunciationErrors};

}

async function sendCompletedResponse() {
    nextbutton.disabled = true;
    const response = getCompleteResponse();
    if (response === null) {
        save_status.textContent = "";
        return;
    }
    const obj = { ...response, trial_id: trialId, clip_id: currentClip.id };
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

    nextbutton.disabled = false;

    console.log(retjson);
    // console.log(response);
    // console.log(reply.status);
}

function isCharacter(char) {
    return (!/[\p{L}\p{N}]/u.test(char))
}

function showSelectableTranscript() {
    const characters = Array.from(currentClip.transcript);
    transcript.textContent = "";

    for (let position = 0; position < characters.length; position++) {
        const character = characters[position];

        if (isCharacter(character)) {
            transcript.append(character);
            continue;
        }

        const button = document.createElement("button");
        button.type = "button";
        button.textContent = character;

        button.addEventListener("click", () => {
            const existingerrors = pronunciation_annotations.querySelector(`[data-position="${position}"]`)
            if (existingerrors !== null) {
                existingerrors.remove();
                return;
            }
            else {
                const details = pronunciation_template.content.firstElementChild.cloneNode(true);
                details.dataset.position = position
                const legend = details.querySelector("legend");
                legend.textContent = `${character}`;
                pronunciation_annotations.append(details);
            }
        });

        transcript.append(button);
    }
}

loadClips();