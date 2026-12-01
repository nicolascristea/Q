-- Re-file items for the Food / Apps / Tips tabs (Dec 1). Run AFTER migration 20261201200000_q_food_apps_tips_tab_order.sql.
-- Built from /mnt/project-files/q-ia/q-ia-item-map-2026-12-01.tsv plus Nick's picks in the doc table 'Edge cases to steer'.
-- Not run yet: needs Nick's yes. Deletes are left to Nick in the app (Luffu, World Cup tickets, two match highlights).
begin;
update catch.entities set kind = 'product', updated_at = now() where id = 'a1000001-0000-0000-0000-000000000036'; -- Suzuki Hayabusa: The Fastest Street Bike
update catch.entities set kind = 'article', updated_at = now() where id = '1e27b804-1752-48dd-a449-ec274f7f6c92'; -- Agentic Scenarios Every Marketer Must Prepare For
update catch.entities set kind = 'product', updated_at = now() where id = 'dab94096-e6e0-4f4d-be9f-c341e89a1a12'; -- Best Tire Chains
update catch.entities set kind = 'product', updated_at = now() where id = 'a1000001-0000-0000-0000-000000000017'; -- Stock-Size vs. 35s: BFGoodrich KO2 vs Nokian Outpost nAT
update catch.entities set kind = 'event', updated_at = now() where id = 'a1000001-0000-0000-0000-000000000004'; -- Free Museum Days in SF
update catch.entities set kind = 'place', updated_at = now() where id = 'a1000001-0000-0000-0000-000000000020'; -- Napa Valley Wineries to Visit
update catch.entities set kind = 'product', updated_at = now() where id = '11c4ab17-7b34-46d1-a6c7-3d36337dd011'; -- Kimono Yukata Market - Japanese kimono/yukata shop
update catch.entities set kind = 'article', updated_at = now() where id = '05c19bee-b5c8-4ab9-8ded-2325b52bacb0'; -- HXR Labs - Healthcare UX Research
update catch.entities set kind = 'design', updated_at = now() where id = 'a1000001-0000-0000-0000-000000000015'; -- Bokashi Ridgelines
update catch.entities set kind = 'design', updated_at = now() where id = '25e690e7-758a-4679-ad5b-1e84ce3813c9'; -- Tesla Roadster Badge Design
update catch.entities set kind = 'design', updated_at = now() where id = 'd12c8bca-86c7-43c3-9568-d7c9b1f60fe0'; -- 6 Biggest Design Trends in 2025
update catch.entities set kind = 'design', updated_at = now() where id = '0f38f236-5c92-44e9-a902-f643729a8f57'; -- Best Japanese Design at Milan Design Week 2026
update catch.entities set kind = 'design', updated_at = now() where id = '29c817b9-c11b-4d0d-a8cf-5cf47e547d8c'; -- Korean Design Culture
update catch.entities set topics = array['design']::text[], updated_at = now() where id = '0987c226-cc75-4efc-8258-2d48d1a5f52c'; -- Site of Sites (Nick: Apps)
update catch.entities set kind = 'design', updated_at = now() where id = 'fdf2abbb-f1e5-4d05-b4d1-bb6d6a8ea033'; -- St Paul's Cathedral Identity by Pentagram
update catch.entities set kind = 'recipe', subtype = 'baking', updated_at = now() where id = 'c5077084-72bb-480a-9f58-45392ea87935'; -- Classic Vanilla Bundt Cake
update catch.entities set kind = 'recipe', subtype = 'mains', updated_at = now() where id = 'ad9ebd56-b822-4b58-a32d-52fc2d99fddc'; -- Crockpot Chili
update catch.entities set kind = 'recipe', subtype = 'mains', updated_at = now() where id = 'e368505a-cc66-4e9e-8523-2ce46b801666'; -- Korean Ground Beef and Rice
update catch.entities set kind = 'recipe', subtype = 'baking', updated_at = now() where id = 'ac70acf0-bf7d-4a18-86cb-ad9cbdbd896d'; -- Lemon Poppy Seed Cake
update catch.entities set kind = 'recipe', subtype = 'sauces', updated_at = now() where id = 'ce34b0db-9a3f-41af-b1d1-66eba4b59635'; -- Lemon Vinaigrette
update catch.entities set kind = 'recipe', subtype = 'breakfast', updated_at = now() where id = '96d2ca75-f39e-4549-a1ab-83023b837d98'; -- Mango Pancakes
update catch.entities set kind = 'recipe', subtype = 'mains', updated_at = now() where id = '915552b9-7b97-46c2-8126-f759ffebc2a1'; -- Meatball Parm Orzo
update catch.entities set kind = 'recipe', subtype = 'salads', updated_at = now() where id = 'c59be0b3-10be-4a02-a4c7-f00e68266951'; -- Orzo Salad
update catch.entities set kind = 'recipe', subtype = 'salads', updated_at = now() where id = '31e80f6f-d990-4af8-9539-48114373f390'; -- Watermelon, Feta, and Mint Salad
update catch.entities set kind = 'recipe', subtype = 'preserves', updated_at = now() where id = '33a0edc2-c97a-4995-baf7-6c64d7294dff'; -- Wild Plum Jam
update catch.entities set kind = 'recipe', subtype = 'drinks', topics = array['health']::text[], updated_at = now() where id = 'f27f07b8-8dd7-4cb1-8d23-73bd4d68523e'; -- Basil-Infused Water for Hormone Balance
update catch.entities set kind = 'recipe', subtype = 'salads', topics = array['health']::text[], updated_at = now() where id = '25f3b963-8bfc-4f93-8831-66cd553dc927'; -- Sulforaphane Salad Recipe
update catch.entities set kind = 'game', updated_at = now() where id = '6bdd4e10-f565-4190-b5a2-edcbdc77d9db'; -- Everybody's Gone to the Rapture
update catch.entities set topics = array['maps']::text[], updated_at = now() where id = 'ea9bf561-5aa5-4485-848a-b0bc539bf9b5'; -- GeoPeaks 3D (Nick: Apps)
update catch.entities set kind = 'game', updated_at = now() where id = 'f101a241-c868-4b19-8474-5eb901130121'; -- Heavy Rain
update catch.entities set kind = 'game', updated_at = now() where id = 'e5f475a4-2a8c-4ea9-aa13-b9e17d9e28d2'; -- Life is Strange
update catch.entities set kind = 'game', updated_at = now() where id = '69c43b04-7fa6-49ee-8c6d-519bb70d8c81'; -- Oxenfree
update catch.entities set kind = 'game', updated_at = now() where id = '474bc9c1-ff45-4ff7-a4e8-9a3910f6cd17'; -- What Remains of Edith Finch
update catch.entities set kind = 'tip', subtype = null, topics = array['ai']::text[], updated_at = now() where id = '919ee312-955b-4b67-999a-60961bcb5344'; -- 9-Page Brand Kit AI Prompt
update catch.entities set kind = 'tip', subtype = null, topics = array['ai']::text[], updated_at = now() where id = '3d986515-3be3-45c0-86e7-f24d49e2275d'; -- AI Cross-Check Prompt Technique
update catch.entities set kind = 'tip', subtype = null, topics = array['ai']::text[], updated_at = now() where id = 'ae519644-4b5b-42e7-9368-5ca1d4fac3bc'; -- AI advisor prompt: challenge assumptions, rate confidence, k
update catch.entities set kind = 'tip', subtype = null, topics = array['ai']::text[], updated_at = now() where id = '7c8d18de-2591-4106-98bf-606649a4505e'; -- Claude Turned Airbnb Photos Into a Fully Explorable 3D Walkt
update catch.entities set topics = array['ai']::text[], updated_at = now() where id = 'a1000001-0001-4000-8000-000000000007'; -- God's Eye View Blew Up. Here's What You Can Do With It.
update catch.entities set topics = array['ai']::text[], updated_at = now() where id = '4feb69f0-4728-4018-b795-72f0b287536f'; -- How to Use Claude Code Skills Like the 1%
update catch.entities set kind = 'tip', subtype = null, topics = array['ai']::text[], updated_at = now() where id = '5274a1df-6790-4044-b184-c8bd2a32a9d0'; -- Strategy as Code — strategy.md for AI Agents
update catch.entities set kind = 'tip', subtype = null, topics = array['ai']::text[], updated_at = now() where id = '3de5fbd5-35db-416e-ac5b-e6636ebd7a18'; -- Vibe Coding Life Hack: Listen to Your Spec Before You Code
update catch.entities set kind = 'tip', subtype = null, topics = array['ai']::text[], updated_at = now() where id = '15b11036-28ca-4518-9926-5358902bf9a6'; -- Vibe Coding Prototypes — New Product Development Workflow
update catch.entities set kind = 'tip', subtype = null, topics = array['garden']::text[], updated_at = now() where id = 'e477b068-eb68-4c35-9bb4-f6fab47c5377'; -- 5 Things to Plant If Starting From Scratch
update catch.entities set kind = 'tip', subtype = null, topics = array['garden']::text[], updated_at = now() where id = '110ecd63-1146-4cd8-a115-d79444cad2f7'; -- Avocado Tree Watering Guide
update catch.entities set kind = 'tip', subtype = null, topics = array['health']::text[], updated_at = now() where id = '7e165d8a-4aab-4ffd-99ac-57bd345825c4'; -- American Healthcare Rewards Those Who Push Back
update catch.entities set kind = 'tip', subtype = null, topics = array['travel']::text[], updated_at = now() where id = 'b3af9a52-b719-4aa0-98c5-a8fe1484b7f1'; -- I took the ultimate US camping road trip, without staying at
update catch.entities set kind = 'tip', subtype = null, topics = array['work']::text[], updated_at = now() where id = '0ee28d42-46fa-4e42-bcfd-4f223cae044c'; -- Japanese negotiators - amygdala bypass: "What would need to 
update catch.entities set kind = 'tip', subtype = null, topics = array['work']::text[], updated_at = now() where id = 'ee4d0672-cad0-4c19-9319-7182b04ff2ff'; -- Job interview prep: Kang's $165K offer strategy
update catch.entities set kind = 'tip', subtype = null, topics = array['work']::text[], updated_at = now() where id = '12d19a82-0885-47a8-ab78-1a7a40e29d6e'; -- Netflix Has Categories — Your Brand Needs Them Too
update catch.entities set kind = 'tip', subtype = null, topics = array['work']::text[], updated_at = now() where id = '686fd3e7-52e3-4547-ad1f-fed40b87a75a'; -- Tim Cook's 3-Sentence Meeting Opener Framework
update catch.entities set kind = 'tip', subtype = null, topics = array['work']::text[], updated_at = now() where id = 'a1000001-0000-0000-0000-000000000023'; -- What I Wish Someone Had Told Me
update catch.entities set topics = array['ai']::text[], updated_at = now() where id = '2e57eed5-a68e-4313-af53-95d7a469e78a'; -- Abridge
update catch.entities set topics = array['ai']::text[], updated_at = now() where id = 'c680efc3-de6d-43e2-a675-affaf83586ac'; -- Cell Architecture Studio
update catch.entities set topics = array['ai']::text[], updated_at = now() where id = '61d0c6e1-fd78-4d61-a0af-9b256a72b667'; -- Diagram Design - AI editorial diagram generator
update catch.entities set topics = array['ai']::text[], updated_at = now() where id = '60186089-894a-4365-9044-fc98e7e5e9f9'; -- ElevenLabs
update catch.entities set topics = array['ai']::text[], updated_at = now() where id = 'a233f6f6-f215-49be-8a82-7d44013513e7'; -- Google Skills - AI Courses
update catch.entities set topics = array['ai']::text[], updated_at = now() where id = '78b53583-b196-4ec3-9bac-b1f4c39097f6'; -- Higgsfield Katana - agentic AI motion designer (works with C
update catch.entities set topics = array['ai']::text[], updated_at = now() where id = '476af9b2-9a81-4dc1-a37f-08bd537e6d14'; -- Huashu-Design
update catch.entities set topics = array['ai']::text[], updated_at = now() where id = 'fcd5d88a-5d22-4d67-ad25-9fa4929c5bea'; -- IronClaw - Open-source AI Agent Security Platform
update catch.entities set topics = array['ai']::text[], updated_at = now() where id = 'b206b3bc-a592-4466-97db-12dad548ddb1'; -- Manus 2.0
update catch.entities set topics = array['ai']::text[], updated_at = now() where id = '1fbdc475-8b62-4758-9a94-979c83e42ca5'; -- Nano Banana 2 - AI Mockup Generation
update catch.entities set topics = array['ai']::text[], updated_at = now() where id = '95e9b33f-0aba-4987-a683-ff2937a4c682'; -- Okara
update catch.entities set topics = array['ai']::text[], updated_at = now() where id = 'da1aa709-30ff-4dc0-9ac4-bad0e1037e97'; -- Open Notebook - open-source Notebook LM alternative
update catch.entities set topics = array['ai']::text[], updated_at = now() where id = '9d801259-ba0c-40ea-a7fc-d02a07aace33'; -- OpenMatter - Infrastructure for Real-World AI Agents
update catch.entities set topics = array['ai']::text[], updated_at = now() where id = '311bad49-1c0c-446b-8934-47dec20de8cf'; -- Paperclip - AI Agent Company Orchestration
update catch.entities set topics = array['ai']::text[], updated_at = now() where id = 'd8a463d7-b1fe-4a3a-9e60-2bfbf840e302'; -- Permion — Neurosymbolic AI: Graphs, Graphons, LGMs
update catch.entities set topics = array['ai']::text[], updated_at = now() where id = '74139448-5498-4211-8829-e0ef3bb0b5b3'; -- Play.ht
update catch.entities set topics = array['ai']::text[], updated_at = now() where id = '45481345-d74d-4428-82b3-2f966a1d86c1'; -- Speechify
update catch.entities set topics = array['ai']::text[], updated_at = now() where id = '9f5849f8-c080-4d54-944a-a824b0c51c52'; -- Taste Skill
update catch.entities set topics = array['ai']::text[], updated_at = now() where id = 'eaef9e58-9e54-4b35-bf89-455b5cef76c3'; -- Vibe Voice
update catch.entities set topics = array['ai']::text[], updated_at = now() where id = 'cf9ee459-249a-43b6-a890-20db884c9a9b'; -- Waddle Labs
update catch.entities set topics = array['ai']::text[], updated_at = now() where id = '818af717-58c4-446a-83f8-d00dd282441c'; -- about.archi.ai — AI Architectural Visualization Prompts
update catch.entities set topics = array['design']::text[], updated_at = now() where id = '69491a4f-7ee1-4e0c-ae12-7c79a0463cb9'; -- Affinity Designer
update catch.entities set topics = array['design']::text[], updated_at = now() where id = '5e006397-c687-40b7-9c22-cdf4f655ca4d'; -- Generator For Designers
update catch.entities set topics = array['design']::text[], updated_at = now() where id = '98b1d167-17f0-4fbd-b012-e9018fa22916'; -- Pixlpin App Screens MCP
update catch.entities set topics = array['design']::text[], updated_at = now() where id = 'cf5852be-454c-4d16-9584-fec27c42896c'; -- Proma - AI-Generated Color Palettes
update catch.entities set topics = array['design']::text[], updated_at = now() where id = 'fee02cae-ede1-4002-bed9-a4e95db35631'; -- SolidWorks killer - text-to-3D CAD tool (19K GitHub stars, e
update catch.entities set topics = array['design']::text[], updated_at = now() where id = '75677d31-5549-4508-ba4f-5dbda7c407c5'; -- TouchDesigner
update catch.entities set topics = array['design']::text[], updated_at = now() where id = 'b86a89fa-4a75-49c2-8e90-0769a7eec5c6'; -- Visu.Haus
update catch.entities set topics = array['dev']::text[], updated_at = now() where id = '3d146d40-4e15-4f19-b4d1-d58345f3fcf7'; -- GitClaw - AI Agent in Git Repo
update catch.entities set topics = array['dev']::text[], updated_at = now() where id = 'ff44b630-5868-4704-b881-31d13d257cb8'; -- Gitingest - GitHub repo ingestion for AI agents
update catch.entities set topics = array['dev']::text[], updated_at = now() where id = '6d49a5e8-2413-4ee0-8ac9-0f455dabd3e9'; -- Vercel UI Library
update catch.entities set topics = array['dev']::text[], updated_at = now() where id = '5cd58797-e696-4ff4-b8a2-0a49fdbc764a'; -- context-hub - API Documentation for AI Agents (Andrew Ng)
update catch.entities set topics = array['dev']::text[], updated_at = now() where id = '781b9ced-fb8a-40a6-836b-5a3586078111'; -- p5.js - Creative Coding with AI (ChatGPT for Motion Design)
update catch.entities set topics = array['health']::text[], updated_at = now() where id = '7c13e47d-ffc2-4b8b-bd9b-fbc5acaa931a'; -- Sesame Care
update catch.entities set topics = array['home']::text[], updated_at = now() where id = '9838e6c1-fc7a-449a-a114-029570e4505a'; -- California DROP Portal
update catch.entities set topics = array['maps']::text[], updated_at = now() where id = 'a1000001-0001-4000-8000-000000000004'; -- Argos Atlas
update catch.entities set topics = array['maps']::text[], updated_at = now() where id = 'a1000001-0001-4000-8000-000000000006'; -- God's Eye View
update catch.entities set topics = array['travel']::text[], updated_at = now() where id = 'f9947329-3979-4af3-acf0-e637f68b8a15'; -- Arvie

-- Dea's backlog, once the lane finishes: recipes to Food, advice to Tips (same rule the new catch prompt uses).
update catch.entities set kind = 'recipe', subtype = null, updated_at = now() where kind = 'article' and subtype = 'recipe';
update catch.entities set kind = 'tip', topics = array[subtype]::text[], subtype = null, updated_at = now() where kind = 'article' and subtype in ('health','mind');
update catch.entities set kind = 'tip', subtype = null, updated_at = now() where kind = 'article' and subtype = 'howto';
commit;
