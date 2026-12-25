// const queryGemini = new Gemini();

// const res = await queryGemini("inout")


// const obj = {
//     getTime:(src,dest)=>{}
//     ,getFare:(src,dest)=>{}
// }


// app.post("/api/", async (req, res) => {
//   try {
//     const { transcript } = req.body;

//     if (!transcript) {
//       return res.status(400).json({ error: "Transcript is required" });
//     }

//     const prompt = `
// Your task: Based on the user's input text, return which function to call and its parameters.

// Available functions:
// 1. getFare(source, destination)
// 2. getTime(source, destination)

// User message:
// "${transcript}"

// Output STRICTLY in this JSON format:
// ["function_name", ["param1", "param2"]]

// Do NOT add extra text, explanation, or formatting.
//     `;

//     const geminiResponse = await queryGemini(prompt);

//     // Ensure response is valid JSON
//     let parsed;
//     try {
//       parsed = JSON.parse(geminiResponse);
//     } catch (e) {
//       return res.status(500).json({ error: "AI returned invalid format", raw: geminiResponse });
//     }

//     const [funName, params] = parsed;

//     if (!funName || !obj[funName]) {
//       return res.status(400).json({ error: "Unknown function requested", funName });
//     }

//     const fn = obj[funName];

//     const result = fn(...params);

//     return res.status(200).json({ data: result });

//   } catch (error) {
//     console.error("API Error:", error);
//     return res.status(500).json({ error: "Internal server error" });
//   }
// });








