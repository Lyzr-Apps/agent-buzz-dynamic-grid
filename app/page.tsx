'use client'

import { useState, useEffect } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Checkbox } from '@/components/ui/checkbox'
import { FiCopy, FiDownload, FiLoader, FiPlus, FiFileText, FiBarChart, FiImage, FiCheck, FiClock, FiTrendingUp } from 'react-icons/fi'

const THEME_VARS = {
  '--background': '30 40% 98%',
  '--foreground': '20 40% 10%',
  '--card': '30 40% 96%',
  '--card-foreground': '20 40% 10%',
  '--popover': '30 40% 94%',
  '--popover-foreground': '20 40% 10%',
  '--primary': '24 95% 53%',
  '--primary-foreground': '30 40% 98%',
  '--secondary': '30 35% 92%',
  '--secondary-foreground': '20 40% 15%',
  '--accent': '12 80% 50%',
  '--accent-foreground': '30 40% 98%',
  '--destructive': '0 84% 60%',
  '--destructive-foreground': '0 0% 98%',
  '--muted': '30 30% 90%',
  '--muted-foreground': '20 25% 45%',
  '--border': '30 35% 88%',
  '--input': '30 30% 80%',
  '--ring': '24 95% 53%',
  '--sidebar-background': '30 38% 95%',
  '--sidebar-foreground': '20 40% 10%',
  '--sidebar-border': '30 35% 88%',
  '--sidebar-primary': '24 95% 53%',
  '--sidebar-primary-foreground': '30 40% 98%',
  '--sidebar-accent': '30 35% 90%',
  '--sidebar-accent-foreground': '20 40% 10%',
  '--radius': '0.875rem'
} as React.CSSProperties

// TypeScript Interfaces
interface CampaignBrief {
  topic: string
  contentTypes: string[]
  audience: string
  tone: 'Professional' | 'Casual' | 'Playful' | 'Authoritative' | ''
}

interface SEOResult {
  score?: number
  keywords?: string[]
  metaDescription?: string
  recommendations?: string[]
  keywordDensity?: Record<string, number>
}

interface GraphicFile {
  file_url: string
  file_name?: string
}

interface CampaignResult {
  id: string
  timestamp: number
  brief: CampaignBrief
  content?: string
  seo?: SEOResult
  graphics?: GraphicFile[]
  rawResponse?: any
}

// Agent IDs
const MARKETING_COORDINATOR_ID = '698e4bca765cd69921ad090e'
const CONTENT_WRITER_ID = '698e4ba584da721176aebe58'
const SEO_ANALYST_ID = '698e4bb0be881a7721b6dd16'
const GRAPHICS_GENERATOR_ID = '698e4bbbc494fb61b1337785'

// Agents Info
const AGENTS = [
  { id: MARKETING_COORDINATOR_ID, name: 'Marketing Coordinator', purpose: 'Orchestrates campaign generation' },
  { id: CONTENT_WRITER_ID, name: 'Content Writer', purpose: 'Creates written content' },
  { id: SEO_ANALYST_ID, name: 'SEO Analyst', purpose: 'Analyzes SEO performance' },
  { id: GRAPHICS_GENERATOR_ID, name: 'Graphics Generator', purpose: 'Creates visual assets' }
]

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) => i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part)
}

function SEOScoreGauge({ score }: { score: number }) {
  const getColor = (s: number) => {
    if (s >= 80) return 'text-green-600'
    if (s >= 50) return 'text-yellow-600'
    return 'text-red-600'
  }

  const getBgColor = (s: number) => {
    if (s >= 80) return 'bg-green-100'
    if (s >= 50) return 'bg-yellow-100'
    return 'bg-red-100'
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <div className={`relative w-32 h-32 rounded-full ${getBgColor(score)} flex items-center justify-center`}>
        <div className="text-center">
          <div className={`text-4xl font-bold ${getColor(score)}`}>{score}</div>
          <div className="text-xs text-muted-foreground">/ 100</div>
        </div>
      </div>
      <Badge variant={score >= 80 ? 'default' : score >= 50 ? 'secondary' : 'destructive'}>
        {score >= 80 ? 'Excellent' : score >= 50 ? 'Good' : 'Needs Improvement'}
      </Badge>
    </div>
  )
}

export default function Home() {
  // Form State
  const [brief, setBrief] = useState<CampaignBrief>({
    topic: '',
    contentTypes: [],
    audience: '',
    tone: ''
  })

  // UI State
  const [isGenerating, setIsGenerating] = useState(false)
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState('content')
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [useSampleData, setUseSampleData] = useState(false)

  // Results State
  const [currentResult, setCurrentResult] = useState<CampaignResult | null>(null)
  const [history, setHistory] = useState<CampaignResult[]>([])

  // Load history from localStorage
  useEffect(() => {
    const stored = localStorage.getItem('marketing_campaigns')
    if (stored) {
      try {
        setHistory(JSON.parse(stored))
      } catch (e) {
        console.error('Failed to load history:', e)
      }
    }
  }, [])

  // Save history to localStorage
  useEffect(() => {
    if (history.length > 0) {
      localStorage.setItem('marketing_campaigns', JSON.stringify(history))
    }
  }, [history])

  // Sample Data Effect
  useEffect(() => {
    if (useSampleData) {
      setBrief({
        topic: 'Q2 Product Launch - AI-Powered Marketing Platform',
        contentTypes: ['Blog Post', 'Social Media', 'Email Campaign'],
        audience: 'B2B SaaS decision makers, marketing directors, growth teams',
        tone: 'Professional'
      })

      // Set sample results
      setCurrentResult({
        id: 'sample-' + Date.now(),
        timestamp: Date.now(),
        brief: {
          topic: 'Q2 Product Launch - AI-Powered Marketing Platform',
          contentTypes: ['Blog Post', 'Social Media', 'Email Campaign'],
          audience: 'B2B SaaS decision makers, marketing directors, growth teams',
          tone: 'Professional'
        },
        content: `# Revolutionize Your Marketing with AI-Powered Automation

**Introducing the Future of Marketing Campaigns**

In today's fast-paced digital landscape, marketing teams need tools that work as hard as they do. Our new AI-powered marketing platform is designed to streamline your entire campaign workflow, from content creation to analytics.

## Key Features

- **Intelligent Content Generation**: Create compelling copy in seconds with our advanced AI writing assistant
- **SEO Optimization**: Built-in SEO analysis ensures your content ranks higher
- **Visual Asset Creation**: Generate stunning graphics without design experience
- **Campaign Orchestration**: Manage multi-channel campaigns from a single dashboard

## Why Choose Our Platform?

Marketing directors and growth teams choose our platform because it delivers measurable results. Our customers report:

- 3x faster campaign creation
- 45% improvement in SEO rankings
- 60% reduction in content production costs
- 2x increase in engagement rates

## Get Started Today

Join hundreds of B2B SaaS companies already transforming their marketing operations. Schedule a demo to see how our platform can accelerate your growth.`,
        seo: {
          score: 87,
          keywords: ['AI marketing', 'marketing automation', 'B2B SaaS', 'campaign management', 'content generation', 'SEO optimization'],
          metaDescription: 'Transform your marketing with AI-powered automation. Create campaigns 3x faster with intelligent content generation, SEO optimization, and visual asset creation.',
          recommendations: [
            'Add more internal links to related content',
            'Include 2-3 more secondary keywords in subheadings',
            'Optimize image alt text for target keywords',
            'Add FAQ section for voice search optimization',
            'Include customer testimonials for social proof'
          ],
          keywordDensity: {
            'AI marketing': 2.1,
            'marketing automation': 1.8,
            'campaign': 3.2,
            'platform': 2.5
          }
        },
        graphics: [
          { file_url: 'https://placehold.co/800x600/ff6b35/white?text=Campaign+Hero+Image', file_name: 'hero-banner.png' },
          { file_url: 'https://placehold.co/1200x630/ff6b35/white?text=Social+Media+Post', file_name: 'social-post.png' },
          { file_url: 'https://placehold.co/600x400/ff6b35/white?text=Email+Header', file_name: 'email-header.png' }
        ]
      })
    } else {
      if (currentResult?.id?.startsWith('sample-')) {
        setCurrentResult(null)
      }
    }
  }, [useSampleData])

  const handleContentTypeToggle = (type: string) => {
    setBrief(prev => ({
      ...prev,
      contentTypes: prev.contentTypes.includes(type)
        ? prev.contentTypes.filter(t => t !== type)
        : [...prev.contentTypes, type]
    }))
  }

  const generateAssets = async () => {
    if (!brief.topic.trim()) {
      setError('Please enter a campaign topic')
      return
    }

    setIsGenerating(true)
    setError('')
    setActiveAgentId(MARKETING_COORDINATOR_ID)

    try {
      const briefMessage = `Campaign Brief:
Topic: ${brief.topic}
Content Types: ${brief.contentTypes.join(', ') || 'All types'}
Target Audience: ${brief.audience || 'General audience'}
Brand Tone: ${brief.tone || 'Professional'}

Please generate comprehensive marketing assets including written content, SEO analysis, and graphics.`

      const result = await callAIAgent(briefMessage, MARKETING_COORDINATOR_ID)

      // Parse response
      const responseData = result?.response?.result || {}
      const status = result?.response?.result?.status || result?.response?.message || ''

      // Extract content (could be in various fields)
      let content = ''
      if (typeof responseData === 'object') {
        content = responseData.content || responseData.text || responseData.message || status || ''
      } else {
        content = result?.response?.message || ''
      }

      // Extract SEO data
      const seo: SEOResult = responseData.seo || {}

      // Extract graphics from TOP LEVEL module_outputs
      const graphics = Array.isArray(result?.module_outputs?.artifact_files)
        ? result.module_outputs.artifact_files
        : []

      // Create campaign result
      const campaign: CampaignResult = {
        id: Date.now().toString(),
        timestamp: Date.now(),
        brief: { ...brief },
        content,
        seo,
        graphics,
        rawResponse: result
      }

      setCurrentResult(campaign)
      setHistory(prev => [campaign, ...prev].slice(0, 10)) // Keep last 10
      setActiveTab('content')

    } catch (err) {
      console.error('Generation failed:', err)
      setError('Failed to generate marketing assets. Please try again.')
    } finally {
      setIsGenerating(false)
      setActiveAgentId(null)
    }
  }

  const loadCampaign = (campaign: CampaignResult) => {
    setCurrentResult(campaign)
    setBrief(campaign.brief)
    setActiveTab('content')
  }

  const startNewCampaign = () => {
    setBrief({
      topic: '',
      contentTypes: [],
      audience: '',
      tone: ''
    })
    setCurrentResult(null)
    setError('')
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
  }

  const downloadImage = (url: string, filename?: string) => {
    const link = document.createElement('a')
    link.href = url
    link.download = filename || 'image.png'
    link.click()
  }

  const downloadAllImages = () => {
    if (currentResult?.graphics) {
      currentResult.graphics.forEach((graphic, index) => {
        downloadImage(graphic.file_url, graphic.file_name || `graphic-${index + 1}.png`)
      })
    }
  }

  const wordCount = currentResult?.content ? currentResult.content.split(/\s+/).length : 0

  return (
    <div style={THEME_VARS} className="min-h-screen bg-gradient-to-br from-[hsl(30,50%,97%)] via-[hsl(20,45%,95%)] to-[hsl(40,40%,96%)]">
      <div className="flex h-screen">
        {/* Left Sidebar - History */}
        <div className="w-80 bg-sidebar-background border-r border-sidebar-border flex flex-col">
          <div className="p-6 border-b border-sidebar-border">
            <h2 className="text-xl font-serif font-semibold text-sidebar-foreground tracking-tight">Marketing Hub</h2>
            <p className="text-sm text-muted-foreground mt-1">Campaign Management</p>
          </div>

          <div className="p-4">
            <Button
              onClick={startNewCampaign}
              className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
            >
              <FiPlus className="mr-2" />
              New Campaign
            </Button>
          </div>

          <ScrollArea className="flex-1 px-4">
            <div className="space-y-2 pb-4">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Recent Campaigns</h3>
              {history.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">No campaigns yet</p>
              ) : (
                history.map(campaign => (
                  <Card
                    key={campaign.id}
                    className="cursor-pointer hover:bg-sidebar-accent transition-colors backdrop-blur-sm bg-card/75"
                    onClick={() => loadCampaign(campaign)}
                  >
                    <CardContent className="p-3">
                      <div className="flex items-start gap-2">
                        <FiFileText className="text-primary mt-1 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{campaign.brief.topic}</p>
                          <div className="flex items-center gap-1 mt-1">
                            <FiClock className="text-xs text-muted-foreground" />
                            <span className="text-xs text-muted-foreground">
                              {new Date(campaign.timestamp).toLocaleDateString()}
                            </span>
                          </div>
                          <div className="flex gap-1 mt-2 flex-wrap">
                            {Array.isArray(campaign.brief.contentTypes) && campaign.brief.contentTypes.slice(0, 2).map(type => (
                              <Badge key={type} variant="secondary" className="text-xs">{type}</Badge>
                            ))}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </ScrollArea>

          {/* Agent Status */}
          <div className="p-4 border-t border-sidebar-border">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Active Agents</h3>
            <div className="space-y-1">
              {AGENTS.map(agent => (
                <div key={agent.id} className="flex items-center gap-2 text-xs">
                  <div className={`w-2 h-2 rounded-full ${activeAgentId === agent.id ? 'bg-green-500 animate-pulse' : 'bg-muted'}`} />
                  <span className="text-sidebar-foreground font-medium">{agent.name}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Header */}
          <div className="bg-background/80 backdrop-blur-md border-b border-border px-8 py-4 flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-serif font-semibold text-foreground tracking-tight">Marketing Team Hub</h1>
              <p className="text-sm text-muted-foreground mt-1">Generate comprehensive marketing assets with AI</p>
            </div>
            <div className="flex items-center gap-3">
              <Label htmlFor="sample-toggle" className="text-sm text-foreground cursor-pointer">Sample Data</Label>
              <Checkbox
                id="sample-toggle"
                checked={useSampleData}
                onCheckedChange={(checked) => setUseSampleData(checked === true)}
              />
            </div>
          </div>

          <ScrollArea className="flex-1">
            <div className="p-8 space-y-6">
              {/* Campaign Brief Form */}
              <Card className="backdrop-blur-md bg-card/75 border-border shadow-lg">
                <CardHeader>
                  <CardTitle className="font-serif tracking-tight">Campaign Brief</CardTitle>
                  <CardDescription>Define your marketing campaign parameters</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Campaign Topic */}
                  <div className="space-y-2">
                    <Label htmlFor="topic" className="text-sm font-medium">Campaign Topic *</Label>
                    <Textarea
                      id="topic"
                      placeholder="Describe your campaign (e.g., Q2 Product Launch, Summer Sale, New Feature Announcement)"
                      value={brief.topic}
                      onChange={(e) => setBrief(prev => ({ ...prev, topic: e.target.value }))}
                      className="min-h-24 bg-background border-input"
                    />
                  </div>

                  {/* Content Types */}
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Content Types</Label>
                    <div className="grid grid-cols-2 gap-3">
                      {['Blog Post', 'Social Media', 'Email Campaign', 'Ad Copy'].map(type => (
                        <div key={type} className="flex items-center space-x-2">
                          <Checkbox
                            id={type}
                            checked={brief.contentTypes.includes(type)}
                            onCheckedChange={() => handleContentTypeToggle(type)}
                          />
                          <Label htmlFor={type} className="text-sm cursor-pointer">{type}</Label>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Target Audience */}
                  <div className="space-y-2">
                    <Label htmlFor="audience" className="text-sm font-medium">Target Audience</Label>
                    <Input
                      id="audience"
                      placeholder="e.g., B2B SaaS decision makers, millennials, small business owners"
                      value={brief.audience}
                      onChange={(e) => setBrief(prev => ({ ...prev, audience: e.target.value }))}
                      className="bg-background border-input"
                    />
                  </div>

                  {/* Brand Tone */}
                  <div className="space-y-2">
                    <Label htmlFor="tone" className="text-sm font-medium">Brand Tone</Label>
                    <Select value={brief.tone} onValueChange={(value: any) => setBrief(prev => ({ ...prev, tone: value }))}>
                      <SelectTrigger id="tone" className="bg-background border-input">
                        <SelectValue placeholder="Select tone" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Professional">Professional</SelectItem>
                        <SelectItem value="Casual">Casual</SelectItem>
                        <SelectItem value="Playful">Playful</SelectItem>
                        <SelectItem value="Authoritative">Authoritative</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Error Message */}
                  {error && (
                    <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-3 text-sm text-destructive">
                      {error}
                    </div>
                  )}

                  {/* Generate Button */}
                  <Button
                    onClick={generateAssets}
                    disabled={isGenerating || !brief.topic.trim()}
                    className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold py-6 text-base shadow-lg shadow-primary/20"
                  >
                    {isGenerating ? (
                      <>
                        <FiLoader className="mr-2 animate-spin" />
                        Generating Marketing Assets...
                      </>
                    ) : (
                      <>
                        <FiTrendingUp className="mr-2" />
                        Generate Marketing Assets
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>

              {/* Results Panel */}
              {currentResult && (
                <Card className="backdrop-blur-md bg-card/75 border-border shadow-xl">
                  <CardHeader>
                    <CardTitle className="font-serif tracking-tight">Campaign Results</CardTitle>
                    <CardDescription>{currentResult.brief.topic}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Tabs value={activeTab} onValueChange={setActiveTab}>
                      <TabsList className="grid w-full grid-cols-3 bg-muted">
                        <TabsTrigger value="content" className="data-[state=active]:bg-background">
                          <FiFileText className="mr-2" />
                          Content
                        </TabsTrigger>
                        <TabsTrigger value="seo" className="data-[state=active]:bg-background">
                          <FiBarChart className="mr-2" />
                          SEO Report
                        </TabsTrigger>
                        <TabsTrigger value="graphics" className="data-[state=active]:bg-background">
                          <FiImage className="mr-2" />
                          Graphics
                        </TabsTrigger>
                      </TabsList>

                      {/* Content Tab */}
                      <TabsContent value="content" className="mt-6 space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <Badge variant="secondary">{wordCount} words</Badge>
                            {currentResult.brief.tone && (
                              <Badge variant="outline">Tone: {currentResult.brief.tone}</Badge>
                            )}
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => copyToClipboard(currentResult.content || '')}
                          >
                            <FiCopy className="mr-2" />
                            Copy
                          </Button>
                        </div>

                        <Card className="bg-background/50 border-border">
                          <CardContent className="p-6 prose prose-sm max-w-none">
                            {renderMarkdown(currentResult.content || 'No content available')}
                          </CardContent>
                        </Card>
                      </TabsContent>

                      {/* SEO Tab */}
                      <TabsContent value="seo" className="mt-6 space-y-6">
                        {currentResult.seo && (
                          <>
                            {/* SEO Score */}
                            {typeof currentResult.seo.score === 'number' && (
                              <div className="flex justify-center">
                                <SEOScoreGauge score={currentResult.seo.score} />
                              </div>
                            )}

                            <div className="grid md:grid-cols-2 gap-6">
                              {/* Keywords */}
                              {Array.isArray(currentResult.seo.keywords) && currentResult.seo.keywords.length > 0 && (
                                <Card className="bg-background/50">
                                  <CardHeader>
                                    <CardTitle className="text-base">Primary Keywords</CardTitle>
                                  </CardHeader>
                                  <CardContent>
                                    <div className="flex flex-wrap gap-2">
                                      {currentResult.seo.keywords.map((keyword, idx) => (
                                        <Badge key={idx} variant="default" className="bg-primary text-primary-foreground">
                                          {keyword}
                                        </Badge>
                                      ))}
                                    </div>
                                  </CardContent>
                                </Card>
                              )}

                              {/* Keyword Density */}
                              {currentResult.seo.keywordDensity && Object.keys(currentResult.seo.keywordDensity).length > 0 && (
                                <Card className="bg-background/50">
                                  <CardHeader>
                                    <CardTitle className="text-base">Keyword Density</CardTitle>
                                  </CardHeader>
                                  <CardContent>
                                    <div className="space-y-2">
                                      {Object.entries(currentResult.seo.keywordDensity).map(([keyword, density]) => (
                                        <div key={keyword} className="flex justify-between items-center text-sm">
                                          <span>{keyword}</span>
                                          <Badge variant="secondary">{density}%</Badge>
                                        </div>
                                      ))}
                                    </div>
                                  </CardContent>
                                </Card>
                              )}
                            </div>

                            {/* Meta Description */}
                            {currentResult.seo.metaDescription && (
                              <Card className="bg-background/50">
                                <CardHeader>
                                  <CardTitle className="text-base">Meta Description</CardTitle>
                                </CardHeader>
                                <CardContent>
                                  <p className="text-sm text-foreground leading-relaxed">{currentResult.seo.metaDescription}</p>
                                  <div className="mt-2 flex items-center gap-2">
                                    <span className="text-xs text-muted-foreground">
                                      {currentResult.seo.metaDescription.length} characters
                                    </span>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => copyToClipboard(currentResult.seo?.metaDescription || '')}
                                    >
                                      <FiCopy className="w-3 h-3" />
                                    </Button>
                                  </div>
                                </CardContent>
                              </Card>
                            )}

                            {/* Recommendations */}
                            {Array.isArray(currentResult.seo.recommendations) && currentResult.seo.recommendations.length > 0 && (
                              <Card className="bg-background/50">
                                <CardHeader>
                                  <CardTitle className="text-base">Improvement Recommendations</CardTitle>
                                </CardHeader>
                                <CardContent>
                                  <ul className="space-y-2">
                                    {currentResult.seo.recommendations.map((rec, idx) => (
                                      <li key={idx} className="flex items-start gap-2 text-sm">
                                        <FiCheck className="text-accent mt-1 flex-shrink-0" />
                                        <span>{rec}</span>
                                      </li>
                                    ))}
                                  </ul>
                                </CardContent>
                              </Card>
                            )}
                          </>
                        )}

                        {(!currentResult.seo || Object.keys(currentResult.seo).length === 0) && (
                          <div className="text-center py-12 text-muted-foreground">
                            <FiBarChart className="w-12 h-12 mx-auto mb-3 opacity-50" />
                            <p>No SEO data available</p>
                          </div>
                        )}
                      </TabsContent>

                      {/* Graphics Tab */}
                      <TabsContent value="graphics" className="mt-6 space-y-4">
                        {Array.isArray(currentResult.graphics) && currentResult.graphics.length > 0 ? (
                          <>
                            <div className="flex justify-end">
                              <Button
                                onClick={downloadAllImages}
                                className="bg-accent hover:bg-accent/90 text-accent-foreground"
                              >
                                <FiDownload className="mr-2" />
                                Download All
                              </Button>
                            </div>

                            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                              {currentResult.graphics.map((graphic, idx) => (
                                <Card key={idx} className="overflow-hidden hover:shadow-xl transition-all duration-300 hover:scale-105 backdrop-blur-sm bg-background/50">
                                  <div className="aspect-video bg-muted relative overflow-hidden">
                                    <img
                                      src={graphic.file_url}
                                      alt={graphic.file_name || `Graphic ${idx + 1}`}
                                      className="w-full h-full object-cover"
                                    />
                                  </div>
                                  <CardContent className="p-4">
                                    <div className="flex items-center justify-between">
                                      <span className="text-sm font-medium truncate">
                                        {graphic.file_name || `Graphic ${idx + 1}`}
                                      </span>
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => downloadImage(graphic.file_url, graphic.file_name)}
                                      >
                                        <FiDownload />
                                      </Button>
                                    </div>
                                  </CardContent>
                                </Card>
                              ))}
                            </div>
                          </>
                        ) : (
                          <div className="text-center py-12 text-muted-foreground">
                            <FiImage className="w-12 h-12 mx-auto mb-3 opacity-50" />
                            <p>No graphics available</p>
                          </div>
                        )}
                      </TabsContent>
                    </Tabs>
                  </CardContent>
                </Card>
              )}

              {/* Empty State */}
              {!currentResult && !isGenerating && (
                <Card className="backdrop-blur-md bg-card/75 border-border">
                  <CardContent className="py-16 text-center">
                    <div className="text-muted-foreground space-y-3">
                      <FiTrendingUp className="w-16 h-16 mx-auto opacity-50" />
                      <h3 className="text-lg font-semibold text-foreground">Ready to Create Your Campaign</h3>
                      <p className="text-sm max-w-md mx-auto">
                        Fill out the campaign brief above and click "Generate Marketing Assets" to create comprehensive content, SEO analysis, and graphics for your marketing campaign.
                      </p>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </ScrollArea>
        </div>
      </div>
    </div>
  )
}
