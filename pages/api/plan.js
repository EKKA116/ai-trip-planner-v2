/**
 * pages/api/plan.js
 * ==================
 * This is the BACKEND API route.
 * It runs on the server, so the Gemini API key stays secret.
 * The frontend sends a POST request here, and this file
 * calls the Gemini API and returns the travel plan.
 */

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed. Use POST." });
  }

  const { budget, members, source, destination, startDate, duration, interests } = req.body;

  if (!source || !destination || !budget || !members || !startDate || !duration) {
    return res.status(400).json({ error: "Please fill in all required fields." });
  }

  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      error: "OpenRouter API key is not configured. Please add it to your .env.local file.",
    });
  }

  const interestsList = interests && interests.length > 0
    ? interests.join(", ")
    : "general sightseeing";

  const prompt = `
You are an expert travel planner. Create a detailed, practical, and exciting travel plan based on the following details:

- Source (departure city): ${source}
- Destination: ${destination}
- Travel start date: ${startDate}
- Trip duration: ${duration}
- Number of travelers: ${members}
- Total budget: ₹${budget} (Indian Rupees)
- Traveler interests: ${interestsList}

Please generate a comprehensive travel plan with the following sections. Use clear headings and structured formatting.

---

## 1. TRIP OVERVIEW
Provide a brief summary of the trip including the best time to visit, weather expectations, and a short description of the destination.

## 2. TRANSPORT OPTIONS
List the best ways to travel from ${source} to ${destination}:
- ✈️ Flights: Airlines, approximate cost per person, flight duration
- 🚂 Trains: Train names/numbers, duration, ticket class recommendations, approximate cost
- 🚌 Buses: Bus operators, duration, approximate cost
- Recommend the best option for this group size and budget.

## 3. HOTEL RECOMMENDATIONS
Suggest 3–4 hotels across different budget ranges:
- Hotel name, location/area, price per night, star rating
- Why it's a good choice for this trip
- Include one budget, one mid-range, and one luxury option.

## 4. FOOD & POPULAR DISHES
- List 5–7 must-try local dishes at ${destination}
- Recommend 3–4 popular restaurants or food streets
- Mention approximate meal costs per person

## 5. DAY-WISE ITINERARY
Create a day-by-day plan for ${duration}:
- Morning, afternoon, and evening activities for each day
- Places to visit with brief descriptions
- Travel time between places
- Estimated entry fees if applicable

## 6. INTEREST-BASED RECOMMENDATIONS
Based on interests in ${interestsList}, suggest:
- Specific activities, spots, or experiences tailored to these interests
- Hidden gems or lesser-known spots

## 7. EMERGENCY SERVICES
Provide essential emergency information for ${destination}:
- Local police number
- Nearest hospital/medical center
- Tourist helpline number
- Embassy contact (if applicable)
- Nearest pharmacy info

## 8. BUDGET BREAKDOWN
Provide a detailed estimated budget breakdown for ${members} travelers over ${duration}:
- Transport (to & from destination): ₹
- Local transport within city: ₹
- Accommodation (total): ₹
- Food & dining: ₹
- Entry fees & activities: ₹
- Shopping & miscellaneous: ₹
- Emergency buffer (10%): ₹
- **TOTAL ESTIMATED COST: ₹**
- Note if the budget of ₹${budget} is sufficient, tight, or needs adjustment.

---

Make the plan friendly, practical, and beginner-traveler-safe. Use emojis to make it visually engaging.
`;

  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "http://localhost:3000",
        "X-Title": "WanderAI Travel Planner",
      },
      body: JSON.stringify({
        model: "openrouter/free",
        messages: [{ role: "user", content: prompt }],
        max_tokens: 4000, 
      }),
    });

  if (!response.ok) {
  const errorData = await response.json();
  console.error("OpenRouter API error:", errorData);
  return res.status(500).json({
    error: `API error: ${errorData?.error?.message || "Unknown error"}`,
  });
}

    const data = await response.json();
    const planText = data?.choices?.[0]?.message?.content || "";

    if (!planText) {
      return res.status(500).json({ error: "AI returned an empty response. Please try again." });
    }

    return res.status(200).json({ plan: planText });

  } catch (error) {
    console.error("Server error:", error);
    return res.status(500).json({
      error: "Something went wrong on the server. Please try again.",
    });
  }
}

