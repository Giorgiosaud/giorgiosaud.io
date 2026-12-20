# Portfolio Collection - Writing Guide

## Voice & Tone

**Voice**: Professional project storyteller highlighting solutions and outcomes
**Tone**: Confident but not boastful, focused on value delivered
**Style**: Clear project narratives with emphasis on challenges solved

### Writing Principles
- Lead with business value, not just tech stack
- Highlight the "why" behind technical decisions
- Show problem-solving skills through challenges
- Be specific about your role and contributions
- Focus on outcomes and measurable impact

## Content Structure

Portfolio entries should follow this narrative:
1. **Project Overview** - What was built and for whom
2. **Your Role** - Specific responsibilities and contributions
3. **Challenges & Solutions** - Problems faced and how you solved them
4. **Key Features** - What makes this project notable
5. **Outcome** - Impact, results, lessons learned

## Creating a New Portfolio Entry

### 1. English Version (`src/content/portfolio/en/{slug}.md`)

```markdown
---
draft: false
workingOn: "Company Name"
selfHealing: "900004"  # 6 chars, no vowels/dashes (use 9xxxxx pattern for portfolio)
country: "Chile"
client: "Client Name"
category: "E-commerce Platform"  # Type of project
project: "Modern Checkout Experience"
resume: "One-line summary of what was built and the outcome."
image: { src: "project-screenshot", alt: "Project preview showing checkout interface" }
publishDate: "2024-08-15"
classes: "bg-clip-text text-transparent bg-gradient-to-b from-purple-300 to-purple-600"
classesClient: "bg-clip-text bg-gradient-to-b text-transparent from-purple-600 to-purple-950"
technologies: ["react", "typescript", "stripe", "tailwind css", "next.js"]
---

# Project Overview: {Project}

**Objective:** …
**Role:** …
**Challenges & Solutions:** each one as challenge → solution → result
**Key Features:** …
**Outcome:** …
```

Use only figures and client names the user provides and the client has approved for public use. Don't estimate or invent metrics; if there are no numbers, describe the outcome qualitatively.

### 2. Spanish Version (`src/content/portfolio/es/{slug}.md`)

Translate while maintaining professional tone and project narrative structure.

## Self-Healing Pattern for Portfolio

Portfolio entries use the `9xxxxx` pattern:
- Start with `9` to distinguish from notes
- Follow with 5 characters (no vowels/dashes)
- Example: `900001`, `900002`, `9abcdf`

## Category Guidelines

Choose categories that describe the project type:
- `E-commerce Platform` - Online stores, shopping experiences
- `SaaS Application` - Software as a service products
- `Corporate Website` - Company websites, landing pages
- `Mobile Application` - Native or hybrid mobile apps
- `Dashboard / Analytics` - Data visualization, admin panels
- `API / Backend Service` - Backend-focused projects
- `Design System` - Component libraries, style guides
- `Private Site` - Internal tools, portals

## Technologies Field

List technologies in order of importance:
```yaml
technologies: ["react", "typescript", "next.js", "tailwind css", "stripe"]
```

Use lowercase, be specific:
- ✅ `"next.js"`, `"vue 3"`, `"node.js"`
- ❌ `"NextJS"`, `"Vue"`, `"Node"`

## Writing Tips

### Good Project Descriptions
✅ Focus on outcomes, with real figures when the user provides them
✅ Say what changed and for whom
✅ Show problem-solving: "Solved X by implementing Y"
✅ Highlight collaboration: "Worked with UX team to..."

### Avoid
❌ Vague claims: "Built a really good website"
❌ Just listing features: "It has authentication and forms"
❌ Tech stack bragging: "Used 47 different technologies"
❌ No context: "Made it faster" (faster than what? by how much?)

## Image Guidelines

- Use descriptive filenames: `checkout-mobile-view.webp`
- Keep images under 500KB
- Provide meaningful alt text
- Show the actual product, not stock photos

## Gradient Classes

Use gradient classes for visual variety:

**Purple** (default):
```yaml
classes: "bg-clip-text text-transparent bg-gradient-to-b from-purple-300 to-purple-600"
classesClient: "bg-clip-text bg-gradient-to-b text-transparent from-purple-600 to-purple-950"
```

**Blue**:
```yaml
classes: "bg-clip-text text-transparent bg-gradient-to-b from-blue-300 to-blue-600"
classesClient: "bg-clip-text bg-gradient-to-b text-transparent from-blue-600 to-blue-950"
```

**Indigo**:
```yaml
classes: "bg-clip-text text-transparent bg-gradient-to-b from-indigo-300 to-indigo-600"
classesClient: "bg-clip-text bg-gradient-to-b text-transparent from-indigo-600 to-indigo-950"
```

## Publishing Checklist

Before setting `draft: false`:
- [ ] Quantifiable outcomes included
- [ ] Challenges show problem-solving skills
- [ ] Technologies list is accurate and relevant
- [ ] Images showcase the actual project
- [ ] Client/company names are approved for public sharing
- [ ] Spanish translation is complete
- [ ] Self-healing code follows 9xxxxx pattern
- [ ] Resume field is concise (under 200 chars)
