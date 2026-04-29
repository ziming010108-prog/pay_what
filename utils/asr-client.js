const { buildServiceUrl, getServiceConfig, hasBackend } = require("./service-config");

const LOCAL_TRANSCRIPT = "今天晚上打车花了 42，用支付宝";

function transcribeWithBackend(filePath, config) {
  return new Promise((resolve, reject) => {
    if (typeof wx === "undefined" || !wx.uploadFile) {
      reject(new Error("wx.uploadFile unavailable"));
      return;
    }

    wx.uploadFile({
      url: buildServiceUrl(config.transcribePath, config),
      filePath,
      name: "audio",
      timeout: config.timeout,
      formData: {
        format: "mp3",
        sample_rate: "16000",
        language: "zh-CN,en"
      },
      success(response) {
        const statusCode = response.statusCode || 0;
        if (statusCode < 200 || statusCode >= 300) {
          reject(new Error(`ASR service returned ${statusCode}`));
          return;
        }

        try {
          const data = typeof response.data === "string" ? JSON.parse(response.data) : response.data;
          const text = data.text || data.transcript || "";
          if (!text.trim()) throw new Error("ASR service returned empty text");
          resolve(text.trim());
        } catch (error) {
          reject(error);
        }
      },
      fail(error) {
        reject(new Error(error.errMsg || "ASR upload failed"));
      }
    });
  });
}

async function transcribeAudio(filePath) {
  const config = getServiceConfig();
  if (!hasBackend(config) || !filePath) {
    return {
      source: "local",
      text: LOCAL_TRANSCRIPT
    };
  }

  try {
    return {
      source: "backend",
      text: await transcribeWithBackend(filePath, config)
    };
  } catch (error) {
    return {
      source: "local",
      warning: error.message,
      text: LOCAL_TRANSCRIPT
    };
  }
}

module.exports = {
  LOCAL_TRANSCRIPT,
  transcribeAudio
};
