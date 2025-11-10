const uploadArea = document.getElementById("uploadArea");
const fileInput = document.getElementById("fileInput");
const pasteBtn = document.getElementById("pasteBtn");
const urlBtn = document.getElementById("urlBtn");
const loadingContainer = document.getElementById("loadingContainer");
const progressFill = document.getElementById("progressFill");
const loadingText = document.getElementById("loadingText");
const resultContainer = document.getElementById("resultContainer");
const resultText = document.getElementById("resultText");
const resultMeta = document.getElementById("resultMeta");
const copyBtn = document.getElementById("copyBtn");

const apiEndpoint = "https://imageocr.mysrv.uz/api/ocr/process";

// drag and drop
uploadArea.addEventListener("dragover", (e) => {
  e.preventDefault();
  uploadArea.classList.add("dragover");
});

uploadArea.addEventListener("dragleave", () => {
  uploadArea.classList.remove("dragover");
});

uploadArea.addEventListener("drop", (e) => {
  e.preventDefault();
  uploadArea.classList.remove("dragover");
  const files = e.dataTransfer.files;
  if (files.length > 0) {
    processImage(files[0]);
  }
});

// click to select
uploadArea.addEventListener("click", () => {
  fileInput.click();
});

fileInput.addEventListener("change", (e) => {
  if (e.target.files.length > 0) {
    processImage(e.target.files[0]);
  }
});

// paste from clipboard
pasteBtn.addEventListener("click", async () => {
  try {
    const clipboardItems = await navigator.clipboard.read();
    for (const item of clipboardItems) {
      for (const type of item.types) {
        if (type.startsWith("image/")) {
          const blob = await item.getType(type);
          processImage(blob);
          return;
        }
      }
    }
    alert("No image found in clipboard");
  } catch (err) {
    alert("Failed to read clipboard. Please grant permission.");
  }
});

// url input
urlBtn.addEventListener("click", async () => {
  const url = prompt("Enter image URL:");
  if (url) {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      processImage(blob);
    } catch (err) {
      alert("Failed to load image from URL");
    }
  }
});

// copy result
copyBtn.addEventListener("click", () => {
  navigator.clipboard.writeText(resultText.textContent);
  copyBtn.textContent = "Copied!";
  setTimeout(() => {
    copyBtn.textContent = "Copy Text";
  }, 2000);
});

async function processImage(file) {
  // hide result
  resultContainer.classList.remove("active");

  // show loading
  loadingContainer.classList.add("active");
  progressFill.style.width = "0%";
  loadingText.textContent = "Uploading... 0%";

  // simulate upload progress
  let progress = 0;
  const progressInterval = setInterval(() => {
    progress += Math.random() * 15;
    if (progress > 95) progress = 95;
    progressFill.style.width = progress + "%";
    loadingText.textContent = `Uploading... ${Math.round(progress)}%`;
  }, 100);

  try {
    const formData = new FormData();
    formData.append("image", file);
    formData.append("language", "eng");

    const response = await fetch(apiEndpoint, {
      method: "POST",
      body: formData,
    });

    clearInterval(progressInterval);
    progressFill.style.width = "100%";
    loadingText.textContent = "Processing... 100%";

    const data = await response.json();

    if (data.success) {
      // show result
      setTimeout(() => {
        loadingContainer.classList.remove("active");
        resultContainer.classList.add("active");

        resultText.textContent = data.data.text || "No text detected";

        resultMeta.innerHTML = `
                            <div class="meta-item">⏱️ ${(
                              data.data.processingTime / 1000
                            ).toFixed(2)}s</div>
                            <div class="meta-item">🎯 ${Math.round(
                              data.data.confidence
                            )}% confidence</div>
                            <div class="meta-item">📦 ${(
                              data.data.metadata.fileSize / 1024
                            ).toFixed(2)} KB</div>
                            <div class="meta-item">🌐 ${data.data.language.toUpperCase()}</div>
                        `;
      }, 500);
    } else {
      throw new Error(data.message || "Processing failed");
    }
  } catch (err) {
    clearInterval(progressInterval);
    loadingContainer.classList.remove("active");
    alert("Error: " + err.message);
  }
}
