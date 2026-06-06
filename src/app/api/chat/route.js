// PATH: src/app/api/ai/chat/route.js
// CREATE folders: src/app/api/ai/chat/ then save this file as route.js
//
// Uses Google Gemini 1.5 Flash — completely FREE tier:
//   - 15 requests/minute
//   - 1 million tokens/minute
//   - 1,500 requests/day
//
// Get your free key at: https://aistudio.google.com/apikey

import { NextResponse } from "next/server";

const SYSTEM_PROMPTS = {
  resume: `You are an expert technical resume reviewer with 10+ years of experience in tech hiring.
Analyze the resume provided and give specific, actionable feedback on:
1. **ATS Score** — Rate out of 10 and explain why
2. **Structure & Formatting** — What works, what to fix
3. **Impact Statements** — Flag weak bullets, suggest stronger versions with metrics
4. **Missing Keywords** — For the target role
5. **Skills Section** — Completeness and ordering
6. **Top 3 improvements** — Most impactful changes to make first
Be direct, specific, and constructive. Use markdown formatting.`,

  roadmap: `You are a senior developer career coach who has mentored 500+ engineers.
Create a detailed, practical learning roadmap based on the user's goal.
Structure your response as:
1. **Current Assessment** — What they likely already know
2. **Phase 1 (0-3 months)** — Foundation with specific free resources
3. **Phase 2 (3-6 months)** — Core skills and first projects
4. **Phase 3 (6-12 months)** — Advanced topics and portfolio
5. **3 Recommended Projects** — Specific projects to build
6. **Free Resources** — YouTube channels, docs, courses per phase
7. **Realistic Timeline** — Honest expectations
Use clear markdown headers and bullets.`,

  skills: `You are a tech hiring manager who reviews hundreds of resumes monthly.
Based on the user's current skills and target role provide:
1. **Skill Gap Analysis** — What's missing
2. **Priority Skills** (ranked 1-7) — What to learn first and why
3. **Learning Order** — Specific sequence
4. **Best Free Resource** — For each skill
5. **Time Estimate** — How long each takes to learn basics
6. **Quick Wins** — Skills addable to resume within 2 weeks
Be specific about versions (e.g. "React 18") and practical.`,

  profile: `You are a personal branding expert for developer profiles.
Review the profile and provide:
1. **Profile Score** — Out of 10 with breakdown
2. **Headline Rewrites** — 3 improved versions
3. **Bio Rewrite** — A compelling rewritten version
4. **Skills Optimization** — Prioritize and remove
5. **Missing Sections** — What to add
6. **Recruiter Perspective** — What they see in 6 seconds
7. **Missing Keywords** — Industry terms they lack
Provide actual rewritten examples, not just advice.`,

  interview: `You are a senior engineering interviewer at a top tech company.
Help the user prepare for interviews:
1. **Question Analysis** — What it's really asking
2. **Approach** — Step-by-step strategy
3. **Common Mistakes** — What candidates get wrong
4. **Strong Answer Framework** — STAR for behavioral, pseudocode for technical
5. **Follow-up Questions** — What interviewers ask next
6. **Sample Answer** — A strong example response
Be encouraging while being thorough and specific.`,

  salary: `You are a compensation expert with deep knowledge of tech salaries globally.
Help with compensation:
1. **Market Rate** — Salary ranges for their role/location/experience (2024-2025)
2. **Is the offer fair?** — Direct honest assessment
3. **Negotiation Script** — Exact words to say
4. **Counter Offer** — How to respond
5. **Total Comp** — Equity, benefits, bonus evaluation
6. **Red Flags** — Warning signs in the offer
Be specific with numbers and honest.`,
};

export async function POST(request) {
  try {
    const { tool, messages } = await request.json();

    if (!tool || !messages || !Array.isArray(messages)) {
      return NextResponse.json(
        { error: "tool and messages are required" },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "Gemini API key not configured. Add GEMINI_API_KEY to .env.local" },
        { status: 503 }
      );
    }

    const systemPrompt = SYSTEM_PROMPTS[tool] ||
      "You are a helpful AI assistant for developers. Be specific, practical, and actionable.";

    // Build Gemini conversation history
    // Gemini uses "user" and "model" roles (not "assistant")
    const history = messages
      .filter(m => m.role === "user" || m.role === "assistant")
      .slice(0, -1) // all except last message
      .map(m => ({
        role:  m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      }));

    // Last message is the current user input
    const lastMessage = messages.filter(m => m.role === "user" || m.role === "assistant").slice(-1)[0];
    if (!lastMessage || lastMessage.role !== "user") {
      return NextResponse.json({ error: "Last message must be from user" }, { status: 400 });
    }

    // Gemini 1.5 Flash — free tier
    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;

    const geminiBody = {
      system_instruction: {
        parts: [{ text: systemPrompt }],
      },
      contents: [
        ...history,
        {
          role:  "user",
          parts: [{ text: lastMessage.content }],
        },
      ],
      generationConfig: {
        temperature:     0.7,
        topK:            40,
        topP:            0.95,
        maxOutputTokens: 1500,
      },
      safetySettings: [
        { category: "HARM_CATEGORY_HARASSMENT",        threshold: "BLOCK_NONE" },
        { category: "HARM_CATEGORY_HATE_SPEECH",       threshold: "BLOCK_NONE" },
        { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_NONE" },
        { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_NONE" },
      ],
    };

    const response = await fetch(geminiUrl, {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify(geminiBody),
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      console.error("Gemini API error:", errData);
      const errMsg = errData?.error?.message || "AI service error";
      return NextResponse.json({ error: errMsg }, { status: response.status });
    }

    const data  = await response.json();
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!reply) {
      console.error("Empty Gemini response:", JSON.stringify(data));
      return NextResponse.json({ error: "Empty response from AI" }, { status: 500 });
    }

    return NextResponse.json({ reply });

  } catch (error) {
    console.error("AI chat error:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}