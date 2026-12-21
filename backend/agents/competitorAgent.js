/**
 * Competitor Analysis Agent — STEP 3 of the autonomous pipeline.
 * 
 * Uses: DeepSeek R1 via OpenRouter (Primary), Groq (Fallback)
 * 
 * Analyzes hardcoded primary competitors for:
 * - SWOT Analysis
 * - Emotional Gap Analysis
 * - Trust Gap Analysis
 * - SEO Gap Analysis
 */
const { generateJSON } = require("./clients/generateJSON");
const { PRIMARY_COMPETITORS, getCompetitorContext } = require("../config/competitors");
const safeParseJSON = require("./jsonParser/jsonParser");

async function competitorAgent(competitorWebsites, personaProfile, researchData, options = {}) {
  // Use hardcoded competitors + any additional ones passed in; callers can
  // override the full context (e.g. the DGM run uses digital-marketing
  // competitors instead of the accounting set) via options.competitorContext.
  const allCompetitors = options.competitorContext || getCompetitorContext();
  const additionalCompetitors = (competitorWebsites || []).filter(c =>
    !PRIMARY_COMPETITORS.some(pc => pc.url.includes(c) || c.includes(pc.url))
  );

  const systemPrompt = `You are a professional competitive intelligence strategist specializing in the Indian Accounting & Finance Education market. You analyze competitors through both strategic (SWOT) and psychological (emotional/trust gaps) lenses. Focus on actionable differentiation opportunities.

CRITICAL RULES:
- Output ONLY valid JSON. No markdown, no prose, no code fences.
- All array fields must be actual JSON arrays of strings.`;

  const userPrompt = `Perform a comprehensive competitive intelligence analysis for the Indian accounting education market.

=== PRIMARY COMPETITORS (Strictly use and compete against these) ===
${allCompetitors}
${additionalCompetitors.length > 0 ? `\nAdditional: ${additionalCompetitors.join(", ")}` : ""}

=== AUDIENCE INTELLIGENCE ===
Reader: ${personaProfile.buyerPersona || "Accounting student"}
Identity Belief: ${personaProfile.identityBelief || "Not specified"}
Target Location: ${personaProfile.targetLocation || "Kolkata"}
Pain Points: ${(personaProfile.painPoints || []).join("; ")}

=== RESEARCH CONTEXT ===
Search Intent: ${researchData.searchIntentAnalysis || (researchData.emotionalSearchPatterns || []).join(", ")}
Trust Signals Needed: ${(researchData.trustSignals || []).join(", ")}
SEO Gaps Found: ${(researchData.seoGaps || []).join(", ")}
ity 3", "opportunity 4", "opportunity 5", "opportunity 6"]

  let resultJSON = null;
  
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      console.log(`  [Competitor Agent] Extracting JSON (Attempt ${attempt})...`);
      const rawResult = await generateJSON(systemPrompt, userPrompt, { 
        model: "gemini-3.5-flash-lite",  // Primary: native JSON mode
        groqModel: "openai/gpt-oss-120b", // Fallback: reliable structured JSON
        temperature: 0.5, 
        maxTokens: 1500,  // JSON structure is ~700 tokens
        json: true
      });
      
      resultJSON = safeParseJSON(rawResult);
      if (resultJSON && resultJSON.swot && Array.isArray(resultJSON.emotionalGaps)) {
        break; // Successfully parsed
      } else {
        throw new Error("Invalid or missing JSON fields");
      }
    } catch (err) {
      console.warn(`  [Competitor Agent] JSON Extraction failed on attempt ${attempt}: ${err.message}`);
      if (attempt === 2) {
        return buildFallbackCompetitorAnalysis(personaProfile);
      }
    }
  }

function buildFallbackCompetitorAnalysis(personaProfile) {
  return {
    swot: {
      strengths: ["Brand recognition", "Large student base"],
      weaknesses: ["Theory-heavy content", "Generic marketing"],
      opportunities: ["Practical skill focus", "Emotional storytelling"],
      threats: ["Market saturation"]
    },
    emotionalGaps: ["Interview anxiety", "Family pressure", "Peer comparison stress"],
    trustGaps: ["No real salary data", "No relatable student stories"],
    seoGaps: ["Location-specific accounting courses", "Practical accounting jobs"],
    positioningAnalysis: "Competitors focus on curriculum features. Opportunity: position as the practical skill bridge for career transformation.",
    messagingWeaknesses: ["Too much jargon", "No empathy"],
    competitorBlindSpots: ["Career guidance", "Confidence building"],
    strategyNotes: "Focus on emotional connection and practical outcomes.",
    contentOpportunities: ["Interview anxiety content", "Practical skill demonstrations"],
    analyzedWebsites: PRIMARY_COMPETITORS.map(c => `${c.name} (${c.url})`),
    methodology: {
      principlesUsed: ["SWOT Analysis", "Emotional Gap Analysis"],
      model: "Fallback (Primary Models Unavailable)",
      competitorsAnalyzed: PRIMARY_COMPETITORS.map(c => c.name),
      approach: "Fallback competitive intelligence based on stored patterns."
    }
  };
}

module.exports = competitorAgent;
