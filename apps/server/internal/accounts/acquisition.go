package accounts

// Keep in sync with apps/web/features/marketing/acquisition.ts and the organizations CHECK constraint.
var acquisitionSources = map[string]bool{
	"chatgpt": true, "perplexity": true, "claude": true, "gemini": true, "copilot": true,
	"google": true, "bing": true, "duckduckgo": true, "brave": true,
	"x": true, "linkedin": true, "reddit": true, "hackernews": true, "github": true, "producthunt": true,
	"other": true,
}

// AcquisitionSource returns value when it is a recorded label, and "" otherwise.
// Unknown values are dropped rather than rejected so they never block sign-up.
func AcquisitionSource(value string) string {
	if acquisitionSources[value] {
		return value
	}
	return ""
}
