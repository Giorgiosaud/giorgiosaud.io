# Team Collection - Writing Guide

## Voice & Tone

**Voice**: Professional yet personable bio that showcases expertise
**Tone**: Confident without being arrogant, approachable and authentic
**Style**: Clear professional narrative with personality

### Writing Principles
- Balance professional credentials with personal touch
- Show expertise through specifics, not generalities
- Include what makes you unique as a developer
- Be honest about your journey and interests
- Make it memorable and human

## Content Structure

Team member profiles should include:
1. **Header** - Name, title, contact info
2. **Professional Summary** - Your value proposition in 2-3 sentences
3. **Key Competencies** - Core skills and expertise areas
4. **Professional Experience** - Relevant work history
5. **Personal Touch** - Interests, philosophy, or what drives you (optional)

## Creating a New Team Member

### 1. English Version (`src/content/team/en/{id}-{name}.md`, e.g. `000002-jane-smith.md`)

```markdown
---
draft: false
name: "Jane Smith"
alias: "Jane"
title: "Senior Full-Stack Developer"
avatar: { src: "jane-smith-photo", alt: "Jane Smith profile photo" }
resume: "Full-stack developer passionate about building accessible, performant web applications"
pathToTranslate: "/team/jane-smith"
publishDate: "2025-01-15 10:00"
---

# {Name}

**{Title}**
Location · contact links

## Professional Summary
## Key Competencies
## Professional Experience
## What Drives Me (optional)
```

Use only facts the person provides (roles, dates, certifications, numbers).

### 2. Spanish Version (`src/content/team/es/{id}-{name}.md`)

Translate while maintaining professional tone and personal authenticity.

## File ID Pattern for Team

The filename is `{6-digit id}-{name}.md`, incrementing the id (`000001-jorge-saud`, `000002-…`).
Notes point to it with `author: 000001-jorge-saud`, so the same filename must exist in `en/` and `es/`.
The team schema has no `selfHealing` or `classes` field; Astro drops them silently.

## Resume Field Guidelines

The `resume` field is a one-line summary:
- Keep under 100 characters
- Focus on specialization or passion
- Make it memorable and unique

Examples:
✅ "Full-stack developer passionate about web accessibility and performance"
✅ "Solutions architect specializing in micro-frontend architectures"
✅ "Frontend engineer who loves building delightful user experiences"

❌ "Developer" (too vague)
❌ "Experienced professional with many skills in various technologies" (too generic)

## Avatar Guidelines

- Use professional but approachable photo
- Square aspect ratio (1:1)
- High quality (at least 800x800px)
- Descriptive alt text including name

## Writing Style Tips

### Professional Section
- Be specific about years of experience
- Quantify achievements when possible
- Include relevant certifications
- List concrete technologies, not "proficient in modern frameworks"

### Personal Section
- Show what makes you unique
- Include non-work interests that relate to your work
- Share your development philosophy
- Make it memorable—give people something to connect with

### Avoid
❌ Generic buzzwords: "team player", "self-starter", "passionate professional"
❌ Listing every technology you've touched once
❌ Vague claims: "expert in everything", "best developer"
❌ All work, no personality—make it human

## Content Sections to Include

**Must Have:**
- Name and title
- Professional summary
- Key competencies
- Contact information

**Should Have:**
- Professional experience
- Education
- Links to GitHub, LinkedIn, portfolio

**Nice to Have:**
- Personal philosophy or "what drives me"
- Speaking engagements
- Writing/blog posts
- Open source contributions
- Hobbies/interests that relate to work

## Publishing Checklist

Before setting `draft: false`:
- [ ] Professional photo uploaded and optimized
- [ ] Contact information is current
- [ ] Spanish translation is complete
- [ ] Links are working and correct
- [ ] Filename follows the `{6-digit id}-{name}.md` pattern
- [ ] Resume field is concise and compelling
- [ ] Content feels authentic, not like a generic resume
- [ ] Quantifiable achievements where possible
