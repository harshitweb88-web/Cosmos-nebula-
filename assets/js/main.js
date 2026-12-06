/* =========================================================
   COSMOS NEBULA — DIGITAL INNOVATION STUDIO
   Frontend interactions and chatbot preview
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {
    const pageLoader = document.getElementById("pageLoader");
    const header = document.querySelector(".site-header");
    const menuToggle = document.getElementById("menuToggle");
    const navLinks = document.getElementById("navLinks");

    /* CINEMATIC INTRO — PORTFOLIO REVEAL */
    const portfolioReveal = document.getElementById("portfolioReveal");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let introStarted = false;

    const openPortfolio = (immediate = false) => {
        if (introStarted) return;
        introStarted = true;

        if (pageLoader) {
            pageLoader.classList.add("portfolio-pulling");
            pageLoader.classList.add("orbital-exit");
        }

        if (portfolioReveal) {
            portfolioReveal.classList.add("portfolio-opening");
        }

        document.body.classList.remove("intro-pending");

        if (immediate) {
            hideLoader();
        } else {
            setTimeout(hideLoader, 1500);
        }
    };

    const hideLoader = () => {
        if (pageLoader) {
            pageLoader.classList.add("hidden");
            pageLoader.setAttribute("aria-hidden", "true");
        }
    };

    if (reducedMotion) {
        window.addEventListener("load", () => {
            setTimeout(() => openPortfolio(false), 3500);
        }, { once: true });
        setTimeout(() => openPortfolio(false), 3500);
    } else {
        window.addEventListener("load", () => {
            setTimeout(() => openPortfolio(false), 3500);
        }, { once: true });

        // Safety fallback if loading is delayed.
        setTimeout(() => openPortfolio(false), 3500);
    }

    /* HEADER SCROLL EFFECT */
    const updateHeader = () => {
        if (header) {
            header.classList.toggle("scrolled", window.scrollY > 30);
        }
    };

    updateHeader();
    window.addEventListener("scroll", updateHeader, { passive: true });

    /* MOBILE NAVIGATION */
    const closeMenu = () => {
        if (!menuToggle || !navLinks) return;

        menuToggle.classList.remove("active");
        navLinks.classList.remove("active");
        menuToggle.setAttribute("aria-expanded", "false");
    };

    if (menuToggle && navLinks) {
        menuToggle.addEventListener("click", () => {
            const isOpen = navLinks.classList.toggle("active");

            menuToggle.classList.toggle("active", isOpen);
            menuToggle.setAttribute("aria-expanded", String(isOpen));
        });

        navLinks.querySelectorAll("a").forEach(link => {
            link.addEventListener("click", closeMenu);
        });

        document.addEventListener("click", event => {
            if (
                !navLinks.contains(event.target) &&
                !menuToggle.contains(event.target)
            ) {
                closeMenu();
            }
        });
    }

    /* SCROLL REVEAL ANIMATIONS */
    const revealElements = document.querySelectorAll(".reveal");

    if ("IntersectionObserver" in window) {
        const revealObserver = new IntersectionObserver(
            entries => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add("visible");
                        revealObserver.unobserve(entry.target);
                    }
                });
            },
            {
                threshold: 0.12,
                rootMargin: "0px 0px -35px 0px"
            }
        );

        revealElements.forEach(element => {
            revealObserver.observe(element);
        });
    } else {
        revealElements.forEach(element => {
            element.classList.add("visible");
        });
    }

    /* CURRENT YEAR */
    const yearElement = document.getElementById("currentYear");

    if (yearElement) {
        yearElement.textContent = new Date().getFullYear();
    }

    /* =====================================================
       COSMOS NEBULA — GEMINI STUDIO ASSISTANT
       Connected through the local /api/chat endpoint.
       ===================================================== */

    const chatLauncher = document.getElementById("chatbotLauncher");
    const chatPanel = document.getElementById("chatbotPanel");
    const chatClose = document.getElementById("chatbotClose");
    const chatForm = document.getElementById("chatbotForm");
    const chatInput = document.getElementById("chatbotInput");
    const chatSend = document.getElementById("chatbotSend");
    const chatMessages = document.getElementById("chatbotMessages");

    if (
        chatLauncher &&
        chatPanel &&
        chatClose &&
        chatForm &&
        chatInput &&
        chatMessages
    ) {
        const openChat = () => {
            chatPanel.classList.add("open");
            chatPanel.setAttribute("aria-hidden", "false");
            chatLauncher.setAttribute("aria-expanded", "true");

            setTimeout(() => chatInput.focus(), 150);
        };

        const closeChat = () => {
            chatPanel.classList.remove("open");
            chatPanel.setAttribute("aria-hidden", "true");
            chatLauncher.setAttribute("aria-expanded", "false");
        };

        chatLauncher.addEventListener("click", () => {
            if (chatPanel.classList.contains("open")) {
                closeChat();
            } else {
                openChat();
            }
        });

        chatClose.addEventListener("click", closeChat);

        /* ADD CHAT MESSAGE SAFELY */
        const addMessage = (message, sender) => {
            const bubble = document.createElement("div");
            bubble.className = `chat-message ${sender === "assistant" ? "bot-message" : "user-message"}`;

            const paragraph = document.createElement("p");
            paragraph.textContent = message;

            bubble.appendChild(paragraph);
            chatMessages.appendChild(bubble);

            chatMessages.scrollTop = chatMessages.scrollHeight;
            return bubble;
        };

        /* COSMOS AI — GEMINI CONNECTION */
        let conversationHistory = [];
        let isSending = false;

        /* TYPING INDICATOR */
        const showTyping = () => {
            const typing = document.createElement("div");
            typing.className = "chat-message bot-message typing";
            typing.setAttribute("aria-label", "Assistant is preparing a response");

            const paragraph = document.createElement("p");
            paragraph.textContent = "Thinking...";

            typing.appendChild(paragraph);
            chatMessages.appendChild(typing);
            chatMessages.scrollTop = chatMessages.scrollHeight;

            return typing;
        };

        /* SEND MESSAGE */
        const sendMessage = async message => {
            const cleanMessage = message.trim().slice(0, 500);

            if (!cleanMessage || isSending) return;

            isSending = true;
            addMessage(cleanMessage, "user");
            chatInput.value = "";
            if (chatSend) chatSend.disabled = true;

            const typing = showTyping();

            try {
                const response = await fetch("/api/chat", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        message: cleanMessage,
                        history: conversationHistory
                    })
                });

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.error || "Cosmos AI could not respond.");
                }

                conversationHistory.push(
                    { role: "user", text: cleanMessage },
                    { role: "assistant", text: data.reply }
                );
                conversationHistory = conversationHistory.slice(-12);

                typing.remove();
                addMessage(data.reply, "assistant");

            } catch (error) {
                typing.remove();
                addMessage(
                    error.message || "Unable to connect to Cosmos AI. Please try again.",
                    "assistant"
                );
            } finally {
                isSending = false;
                if (chatSend) chatSend.disabled = false;
                chatInput.focus();
            }
        };

        chatForm.addEventListener("submit", event => {
            event.preventDefault();
            sendMessage(chatInput.value);
        });

        /* SUGGESTION BUTTONS */
        document.querySelectorAll("[data-message]").forEach(button => {
            button.addEventListener("click", () => {
                const message = button.getAttribute("data-message");

                if (message) {
                    openChat();
                    sendMessage(message);
                }
            });
        });

        /* ESCAPE KEY */
        document.addEventListener("keydown", event => {
            if (event.key === "Escape") {
                closeChat();
            }
        });
    }



    /* COSMOS_AI_EXPERIENCE_V1 — REAL GEMINI WORKSPACE */
    const aiExperience = document.getElementById("aiExperience");
    const aiExperienceClose = document.getElementById("aiExperienceClose");
    const aiExperienceInput = document.getElementById("aiExperienceInput");
    const aiExperienceForm = document.getElementById("aiExperienceForm");
    const aiExperienceMessages = document.getElementById("aiExperienceMessages");
    const aiExperienceSend = document.getElementById("aiExperienceSend");
    const aiExperienceNew = document.getElementById("aiExperienceNew");
    const aiExperiencePrompts = document.getElementById("aiExperiencePrompts");

    if (aiExperience && aiExperienceClose && aiExperienceInput &&
        aiExperienceForm && aiExperienceMessages && aiExperienceSend) {

        let aiExperienceHistory = [];
        let aiExperienceBusy = false;

        const openAIExperience = () => {
            aiExperience.classList.add("is-open");
            aiExperience.setAttribute("aria-hidden", "false");
            document.body.classList.add("ai-experience-visible");
            window.setTimeout(() => aiExperienceInput.focus(), 180);
        };

        const closeAIExperience = () => {
            aiExperience.classList.remove("is-open");
            aiExperience.setAttribute("aria-hidden", "true");
            document.body.classList.remove("ai-experience-visible");
        };

        document.querySelectorAll(".ai-experience-open").forEach(link => {
            link.addEventListener("click", event => {
                event.preventDefault();
                openAIExperience();
            });
        });

        aiExperienceClose.addEventListener("click", closeAIExperience);

        aiExperience.addEventListener("click", event => {
            if (event.target === aiExperience) closeAIExperience();
        });

        const addAIWorkMessage = (message, sender) => {
            const bubble = document.createElement("article");
            bubble.className = "ai-work-message " +
                (sender === "user" ? "ai-work-user" : "ai-work-assistant");

            const label = document.createElement("span");
            label.className = "ai-work-sender";
            label.textContent = sender === "user" ? "YOU" : "COSMOS AI";

            const paragraph = document.createElement("p");
            paragraph.textContent = message;

            bubble.append(label, paragraph);
            aiExperienceMessages.appendChild(bubble);
            aiExperienceMessages.scrollTop = aiExperienceMessages.scrollHeight;
            return bubble;
        };

        const resetAIExperience = () => {
            if (aiExperienceBusy) return;
            aiExperienceHistory = [];
            aiExperienceMessages.replaceChildren();
            addAIWorkMessage(
                "A fresh page. A new thought. What would you like to explore?",
                "assistant"
            );
            aiExperienceInput.focus();
        };

        aiExperienceNew?.addEventListener("click", resetAIExperience);

        aiExperiencePrompts?.addEventListener("click", event => {
            const button = event.target.closest("[data-ai-prompt]");
            if (!button || aiExperienceBusy) return;
            aiExperienceInput.value = button.dataset.aiPrompt || "";
            aiExperienceForm.requestSubmit();
        });

        const sendAIExperienceMessage = async message => {
            const cleanMessage = message.trim().slice(0, 500);
            if (!cleanMessage || aiExperienceBusy) return;

            aiExperienceBusy = true;
            aiExperienceSend.disabled = true;
            aiExperienceInput.disabled = true;
            aiExperiencePrompts?.classList.add("ai-exp-prompts-hidden");

            addAIWorkMessage(cleanMessage, "user");
            aiExperienceInput.value = "";

            const typing = document.createElement("article");
            typing.className = "ai-work-message ai-work-assistant ai-work-typing";
            typing.innerHTML = '<span class="ai-work-sender">COSMOS AI</span><p><i></i><i></i><i></i><span>Thinking through your question</span></p>';
            aiExperienceMessages.appendChild(typing);
            aiExperienceMessages.scrollTop = aiExperienceMessages.scrollHeight;

            try {
                const response = await fetch("/api/chat", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        message: cleanMessage,
                        history: aiExperienceHistory
                    })
                });

                const data = await response.json();
                if (!response.ok) {
                    throw new Error(data.error || "Cosmos AI could not respond. Please try again.");
                }
                if (typeof data.reply !== "string" || !data.reply.trim()) {
                    throw new Error("The AI returned an empty response. Please try again.");
                }

                aiExperienceHistory.push(
                    { role: "user", text: cleanMessage },
                    { role: "assistant", text: data.reply }
                );
                aiExperienceHistory = aiExperienceHistory.slice(-12);
                typing.remove();
                addAIWorkMessage(data.reply, "assistant");

            } catch (error) {
                typing.remove();
                addAIWorkMessage(
                    error.message || "Unable to reach Cosmos AI. Please try again.",
                    "assistant"
                );
            } finally {
                aiExperienceBusy = false;
                aiExperienceSend.disabled = false;
                aiExperienceInput.disabled = false;
                aiExperienceInput.focus();
            }
        };

        aiExperienceForm.addEventListener("submit", event => {
            event.preventDefault();
            sendAIExperienceMessage(aiExperienceInput.value);
        });

        document.addEventListener("keydown", event => {
            if (event.key === "Escape" && aiExperience.classList.contains("is-open")) {
                closeAIExperience();
            }
        });
    }
    /* END COSMOS_AI_EXPERIENCE_V1 */



/* COSMOS_PYTHON_LAB_V1 */
(() => {
    const lab = document.querySelector("#pythonLab");
    if (!lab) return;

    const fileInput = lab.querySelector("#csvFile");
    const fileName = lab.querySelector("#csvFileName");
    const analyzeButton = lab.querySelector("#csvAnalyze");
    const downloadButton = lab.querySelector("#csvDownload");
    const status = lab.querySelector("#csvStatus");
    const results = lab.querySelector("#csvResults");
    const metrics = lab.querySelector("#csvMetrics");
    const insights = lab.querySelector("#csvInsights");
    const previewHead = lab.querySelector("#csvPreviewHead");
    const previewBody = lab.querySelector("#csvPreviewBody");
    const previewCount = lab.querySelector("#csvPreviewCount");
    const close = lab.querySelector("#pythonLabClose");
    let analysed = false;

    function openLab(event) {
        if (event) event.preventDefault();
        lab.classList.add("is-open");
        lab.setAttribute("aria-hidden", "false");
        document.body.classList.add("python-lab-opened");
    }

    function closeLab() {
        lab.classList.remove("is-open");
        lab.setAttribute("aria-hidden", "true");
        document.body.classList.remove("python-lab-opened");
    }

    document.querySelectorAll(".python-lab-open").forEach(button =>
        button.addEventListener("click", openLab)
    );
    close.addEventListener("click", closeLab);
    lab.addEventListener("click", event => {
        if (event.target === lab) closeLab();
    });
    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && lab.classList.contains("is-open")) closeLab();
    });

    fileInput.addEventListener("change", () => {
        const file = fileInput.files[0];
        fileName.textContent = file ? file.name : "No file selected";
        analysed = false;
        downloadButton.disabled = true;
        results.hidden = true;
        status.textContent = file ? "Ready to analyse." : "Choose a CSV file to begin.";
    });

    function makeMetric(label, value, detail) {
        const card = document.createElement("div");
        card.className = "csv-metric-card";
        const small = document.createElement("span");
        small.textContent = label;
        const strong = document.createElement("strong");
        strong.textContent = value;
        const note = document.createElement("small");
        note.textContent = detail;
        card.append(small, strong, note);
        return card;
    }

    function addCell(row, value, header = false) {
        const cell = document.createElement(header ? "th" : "td");
        cell.textContent = value == null || value === "" ? "—" : String(value);
        row.appendChild(cell);
    }

    function renderAnalysis(data) {
        metrics.replaceChildren(
            makeMetric("ROWS", data.row_count.toLocaleString(), "Records analysed"),
            makeMetric("COLUMNS", data.column_count.toLocaleString(), "Fields detected"),
            makeMetric("MISSING VALUES", data.missing_total.toLocaleString(), "Empty cells"),
            makeMetric("DUPLICATE ROWS", data.duplicate_rows.toLocaleString(), "Repeated records")
        );

        insights.replaceChildren();
        data.columns.forEach(column => {
            const row = document.createElement("tr");
            addCell(row, column.name);
            addCell(row, column.numeric ? "Numeric" : "Text");
            addCell(row, column.missing);
            const stats = column.stats;
            const summary = stats
                ? `Count ${stats.count} · Sum ${stats.sum} · Avg ${stats.average} · Min ${stats.minimum} · Max ${stats.maximum}`
                : "No numeric summary";
            addCell(row, summary);
            insights.appendChild(row);
        });

        const headerRow = document.createElement("tr");
        data.columns.forEach(column => addCell(headerRow, column.name, true));
        previewHead.replaceChildren(headerRow);
        previewBody.replaceChildren();
        data.preview.forEach(values => {
            const row = document.createElement("tr");
            values.forEach(value => addCell(row, value));
            previewBody.appendChild(row);
        });
        previewCount.textContent = `Showing ${data.preview.length} of ${data.row_count} rows`;
        results.hidden = false;
    }

    async function postFile(url) {
        const file = fileInput.files[0];
        if (!file) throw new Error("Choose a CSV file first.");
        const form = new FormData();
        form.append("file", file);
        const response = await fetch(url, { method: "POST", body: form });
        if (!response.ok) {
            let message = "Request failed. Please try again.";
            try {
                const data = await response.json();
                message = data.error || message;
            } catch {}
            throw new Error(message);
        }
        return response;
    }

    analyzeButton.addEventListener("click", async () => {
        analyzeButton.disabled = true;
        downloadButton.disabled = true;
        analysed = false;
        status.textContent = "Analysing your dataset…";
        try {
            const response = await postFile("/api/csv/analyze");
            const data = await response.json();
            renderAnalysis(data);
            analysed = true;
            downloadButton.disabled = false;
            status.textContent = "Analysis complete.";
        } catch (error) {
            status.textContent = error.message;
        } finally {
            analyzeButton.disabled = false;
        }
    });

    downloadButton.addEventListener("click", async () => {
        if (!analysed) return;
        downloadButton.disabled = true;
        status.textContent = "Preparing your Excel report…";
        try {
            const response = await postFile("/api/csv/report");
            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            const original = fileInput.files[0].name.replace(/\.csv$/i, "");
            link.href = url;
            link.download = `${original || "dataset"}_report.xlsx`;
            document.body.appendChild(link);
            link.click();
            link.remove();
            URL.revokeObjectURL(url);
            status.textContent = "Excel report generated.";
        } catch (error) {
            status.textContent = error.message;
        } finally {
            downloadButton.disabled = false;
        }
    });
})();
/* END COSMOS_PYTHON_LAB_V1 */

/* COSMOS NEBULA — CONTACT CHOOSER */
    const contactToggle = document.getElementById("contactChooserToggle");
    const contactChooser = document.getElementById("contactChooser");

    if (contactToggle && contactChooser) {
        contactToggle.addEventListener("click", () => {
            const isOpen = contactToggle.getAttribute("aria-expanded") === "true";
            contactToggle.setAttribute("aria-expanded", String(!isOpen));
            contactChooser.hidden = isOpen;
        });

        document.addEventListener("click", event => {
            if (!contactToggle.contains(event.target) &&
                !contactChooser.contains(event.target)) {
                contactChooser.hidden = true;
                contactToggle.setAttribute("aria-expanded", "false");
            }
        });

        document.addEventListener("keydown", event => {
            if (event.key === "Escape") {
                contactChooser.hidden = true;
                contactToggle.setAttribute("aria-expanded", "false");
            }
        });
    }


    /* COSMOS NEBULA — INTERACTIVE FOUR-STAGE PROCESS */
    const processModal = document.getElementById("processModal");
    const processCards = document.querySelectorAll(".process-details");

    if (processModal && processCards.length === 4) {
        const processStages = [
            {
                name: "Discuss",
                eyebrow: "STAGE 01 — UNDERSTAND",
                caption: "IDEAS IN MOTION",
                intro: "Every meaningful project starts with understanding. We take time to learn what you want to create, who it is for and what success means to you.",
                actions: [
                    "Understand your idea, goals and expectations.",
                    "Identify your audience and their needs.",
                    "Discuss priorities, references and constraints.",
                    "Define the project direction and next steps."
                ],
                outcome: "A shared understanding of the project, its priorities and a practical direction for moving forward.",
                note: "Your input matters from the very beginning. No assumptions — just a clear conversation."
            },
            {
                name: "Design",
                eyebrow: "STAGE 02 — PLAN & IMAGINE",
                caption: "THE CREATIVE DIRECTION",
                intro: "We turn the agreed direction into a structured experience. Every screen, interaction and visual decision has a purpose.",
                actions: [
                    "Plan the structure and user journey.",
                    "Explore layouts, wireframes and visual concepts.",
                    "Establish colours, typography and design direction.",
                    "Review feedback and refine the proposed experience."
                ],
                outcome: "A clear design direction and agreed structure that guide the development work.",
                note: "You get the opportunity to review the direction and share feedback before development begins."
            },
            {
                name: "Develop",
                eyebrow: "STAGE 03 — BUILD & REFINE",
                caption: "BUILT WITH PURPOSE",
                intro: "With the direction agreed, we bring the experience to life through thoughtful development, careful integration and testing.",
                actions: [
                    "Build the agreed interface and functionality.",
                    "Connect required features and integrations.",
                    "Adapt the experience for relevant screen sizes.",
                    "Test, review and refine the implementation."
                ],
                outcome: "A working version of the agreed solution, ready for final review and preparation.",
                note: "Progress can be reviewed at agreed milestones so feedback stays part of the process."
            },
            {
                name: "Deliver",
                eyebrow: "STAGE 04 — LAUNCH & HANDOVER",
                caption: "READY TO LAUNCH",
                intro: "We prepare the finished project for handover or launch, making sure the agreed work is reviewed and the next steps are clear.",
                actions: [
                    "Complete the final review and agreed refinements.",
                    "Prepare deployment or launch where included.",
                    "Share agreed files, access details and documentation.",
                    "Explain the handover and discuss any support arrangements."
                ],
                outcome: "A completed project with the agreed deliverables and clear handover guidance.",
                note: "Launch, hosting and post-launch support are handled according to the agreed project scope."
            }
        ];

        const modalTitle = document.getElementById("processModalTitle");
        const modalEyebrow = document.getElementById("processModalEyebrow");
        const modalIntro = document.getElementById("processModalIntro");
        const modalActions = document.getElementById("processModalActions");
        const modalOutcome = document.getElementById("processModalOutcome");
        const modalNote = document.getElementById("processModalNote");
        const progressFill = document.getElementById("processProgressFill");
        const progressLabel = document.getElementById("processProgressLabel");
        const visualCore = document.getElementById("processVisualCore");
        const visualCaption = document.getElementById("processVisualCaption");
        const stepName = document.getElementById("processModalStepName");
        const prevButton = document.getElementById("processPrev");
        const nextButton = document.getElementById("processNext");
        const closeButton = processModal.querySelector(".process-modal-close");

        let activeProcessStage = 0;
        let previousProcessFocus = null;

        function renderProcessStage() {
            const stage = processStages[activeProcessStage];
            const processVisual = document.querySelector(".process-modal-visual");

            // COSMOS_MODAL_SCENE_SWITCH_V1
            const sceneTemplateIds = [
                "processSceneDiscuss",
                "processSceneDesign",
                "processSceneDevelop",
                "processSceneDeliver"
            ];
            const selectedScene = document.getElementById(
                sceneTemplateIds[activeProcessStage]
            );
            if (selectedScene && processVisual) {
                const existingScene = processVisual.querySelector(".experience");
                const newScene = selectedScene.content.cloneNode(true);

                if (existingScene) {
                    existingScene.replaceWith(newScene);
                } else {
                    processVisual.appendChild(newScene);
                }
            }

            if (processVisual) {
                processVisual.dataset.stage = String(activeProcessStage + 1);
            }

            modalTitle.textContent = stage.name;
            modalEyebrow.textContent = stage.eyebrow;
            modalIntro.textContent = stage.intro;
            modalOutcome.textContent = stage.outcome;
            modalNote.textContent = stage.note;
            visualCore.textContent = String(activeProcessStage + 1).padStart(2, "0");
            visualCaption.textContent = stage.caption;
            stepName.textContent = stage.name.toUpperCase();
            progressLabel.textContent =
                String(activeProcessStage + 1).padStart(2, "0") + " / 04";
            progressFill.style.width =
                ((activeProcessStage + 1) * 25) + "%";

            modalActions.replaceChildren();
            stage.actions.forEach(item => {
                const li = document.createElement("li");
                li.textContent = item;
                modalActions.appendChild(li);
            });

            prevButton.disabled = activeProcessStage === 0;
            nextButton.innerHTML = activeProcessStage === 3
                ? "Back to beginning"
                : 'Next stage <span aria-hidden="true">→</span>';

            const copy = processModal.querySelector(".process-modal-copy");
            copy.style.animation = "none";
            void copy.offsetWidth;
            copy.style.animation = "";
        }

        let processHistoryEntry = false;

        function openProcessModal(index) {
            activeProcessStage = index;
            previousProcessFocus = processCards[index].querySelector("summary");
            renderProcessStage();

            if (processModal.hidden) {
                history.pushState({ cosmosProcessModal: true }, "", location.href);
                processHistoryEntry = true;
            }

            processModal.hidden = false;
            processModal.setAttribute("aria-hidden", "false");
            document.body.classList.add("process-modal-open");

            requestAnimationFrame(() => {
                processModal.classList.add("is-open");
                closeButton.focus();
            });
        }

        function closeProcessModal(fromPopState = false) {
            if (processModal.hidden) return;

            if (!fromPopState && processHistoryEntry) {
                processHistoryEntry = false;
                history.back();
            } else if (fromPopState) {
                processHistoryEntry = false;
            }

            processModal.classList.remove("is-open");
            processModal.setAttribute("aria-hidden", "true");
            document.body.classList.remove("process-modal-open");

            setTimeout(() => {
                if (!processModal.classList.contains("is-open")) {
                    processModal.hidden = true;
                    if (previousProcessFocus) previousProcessFocus.focus();
                }
            }, 400);
        }

        window.addEventListener("popstate", () => {
            if (processHistoryEntry && !processModal.hidden) {
                closeProcessModal(true);
            }
        });

        processCards.forEach((details, index) => {
            const summary = details.querySelector("summary");
            if (!summary) return;

            summary.addEventListener("click", event => {
                event.preventDefault();
                openProcessModal(index);
            });
        });

        prevButton.addEventListener("click", () => {
            if (activeProcessStage > 0) {
                activeProcessStage--;
                renderProcessStage();
            }
        });

        nextButton.addEventListener("click", () => {
            activeProcessStage = activeProcessStage === 3
                ? 0
                : activeProcessStage + 1;
            renderProcessStage();
        });

        processModal.querySelectorAll("[data-process-close]").forEach(control => {
            control.addEventListener("click", closeProcessModal);
        });

        document.addEventListener("keydown", event => {
            if (event.key === "Escape" && !processModal.hidden) {
                closeProcessModal();
            }
        });
    }
    /* END INTERACTIVE PROCESS */


    /* COSMOS_WEB_CREATOR_V1 */
    (() => {
        const modal = document.getElementById("webCreator");
        const form = document.getElementById("creatorForm");
        if (!modal || !form) return;

        const loading = document.getElementById("creatorLoading");
        const result = document.getElementById("creatorResult");
        const closeControls = modal.querySelectorAll("[data-creator-close]");
        const createButton = form.querySelector('[type="submit"]');
        let previousFocus = null;
        let createTimer = null;

        const setText = (selector, value) => {
            const element = modal.querySelector(selector);
            if (element) element.textContent = value;
        };

        function openCreator(event) {
            if (event) event.preventDefault();
            previousFocus = document.activeElement;
            modal.hidden = false;
            modal.setAttribute("aria-hidden", "false");
            document.body.classList.add("web-creator-open");
            requestAnimationFrame(() => {
                modal.classList.add("is-open");
                const first = form.querySelector("input");
                if (first) first.focus();
            });
        }

        function closeCreator() {
            if (modal.hidden) return;
            modal.classList.remove("is-open");
            modal.setAttribute("aria-hidden", "true");
            document.body.classList.remove("web-creator-open");
            window.clearTimeout(createTimer);
            setTimeout(() => {
                if (!modal.classList.contains("is-open")) modal.hidden = true;
                if (previousFocus && previousFocus.focus) previousFocus.focus();
            }, 350);
        }

        function resetCreator() {
            window.clearTimeout(createTimer);
            form.hidden = false;
            loading.hidden = true;
            result.hidden = true;
            createButton.disabled = false;
        }

        function buildPreview(data) {
            const brand = data.get("brand").trim();
            const person = data.get("person").trim();
            const work = data.get("work").trim();
            const email = data.get("email").trim();
            const about = data.get("about").trim();
            const audience = data.get("audience").trim() || "people looking for thoughtful work";

            setText("[data-site-brand]", brand);
            setText("[data-site-work]", work.toUpperCase());
            setText("[data-site-hero]", about);
            setText("[data-site-about]", about);
            setText("[data-site-community]",
                "To " + audience + ", we want this to feel like more than another website. " +
                "It is a place to discover " + brand +
                ", understand the care behind the work and begin a genuine connection.");
            setText("[data-site-footer]",
                "A little corner of the internet, made for " + brand +
                ". Created with " + person + ". You can also reach us at " + email + ".");

            const whatsappURL = "https://wa.me/917717334974?text=" +
                encodeURIComponent("Hello COSMOS NEBULA, I would like to create a website for " + brand + ".");
            modal.querySelectorAll("[data-site-whatsapp]").forEach(link => {
                link.href = whatsappURL;
            });

            const hero = modal.querySelector(".mini-hero h2");
            hero.innerHTML = "A vision of your own.<br><em>Made to matter.</em>";

            const site = document.getElementById("miniSite");
            site.dataset.brand = brand;
        }

        modal.querySelectorAll(".web-creator-open").forEach(link => {
            link.addEventListener("click", openCreator);
        });
        document.querySelectorAll(".service-web .service-content a").forEach(link => {
            link.addEventListener("click", openCreator);
        });

        closeControls.forEach(control => control.addEventListener("click", closeCreator));
        document.getElementById("creatorEdit").addEventListener("click", () => {
            result.hidden = true;
            form.hidden = false;
            form.querySelector('[name="person"]').focus();
        });


        form.addEventListener("submit", event => {
            event.preventDefault();
            if (!form.reportValidity()) return;

            const data = new FormData(form);
            createButton.disabled = true;
            form.hidden = true;
            result.hidden = true;
            loading.hidden = false;

            const messages = [
                "Finding your visual direction...",
                "Shaping your story with care...",
                "Building your little digital world...",
                "Adding depth, motion and finishing touches..."
            ];
            let messageIndex = 0;
            const messageTimer = window.setInterval(() => {
                messageIndex = (messageIndex + 1) % messages.length;
                setText("#creatorLoadingText", messages[messageIndex]);
            }, 1200);

            createTimer = window.setTimeout(() => {
                window.clearInterval(messageTimer);
                buildPreview(data);
                loading.hidden = true;
                result.hidden = false;
                createButton.disabled = false;
                result.scrollIntoView({ behavior: "smooth", block: "start" });
            }, 5000);
        });

        document.addEventListener("keydown", event => {
            if (event.key === "Escape" && !modal.hidden) closeCreator();
        });
    })();
    /* END COSMOS_WEB_CREATOR_V1 */


    console.log("COSMOS NEBULA — Frontend initialized.");

    /* COSMOS NEBULA — TACTILE CLICK FEEDBACK */
    document.addEventListener("pointerdown", event => {
        const control = event.target.closest(
            "button, a.button, a.contact-choice, a.nav-contact"
        );

        if (!control || control.disabled || event.button > 0) return;

        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            return;
        }

        const rect = control.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height) * 1.8;

        const ripple = document.createElement("span");
        ripple.className = "cn-click-ripple";
        ripple.setAttribute("aria-hidden", "true");

        ripple.style.width = `${size}px`;
        ripple.style.height = `${size}px`;
        ripple.style.left = `${event.clientX - rect.left - size / 2}px`;
        ripple.style.top = `${event.clientY - rect.top - size / 2}px`;

        control.insertBefore(ripple, control.firstChild);
        ripple.addEventListener("animationend", () => ripple.remove(), {
            once: true
        });
    }, { passive: true });


});


/* COSMOS DIGITAL EXPERIENCE INTERACTION V2 */
(() => {
    const visual = document.querySelector(".digital-visual");
    if (!visual) return;

    const modes = {
        discover: {
            kicker: "A NEW PERSPECTIVE",
            title: "Ideas made<br>to be explored.",
            description: "Thoughtful design. Meaningful interaction.",
            link: "Discover more",
            card: "FORM<br>MEETS<br>FUNCTION"
        },
        explore: {
            kicker: "BUILT FOR CURIOSITY",
            title: "Every detail<br>has a purpose.",
            description: "Move through ideas. Find new possibilities.",
            link: "Explore the details",
            card: "DETAIL<br>INTO<br>DEPTH"
        },
        connect: {
            kicker: "MADE TO CONNECT",
            title: "Bring people<br>closer together.",
            description: "Clear journeys. Human-centred experiences.",
            link: "Start a conversation",
            card: "PEOPLE<br>OVER<br>PIXELS"
        }
    };

    const kicker = visual.querySelector(".digital-kicker");
    const title = visual.querySelector(".digital-preview-title");
    const description = visual.querySelector(".digital-preview-description");
    const link = visual.querySelector(".digital-preview-link");
    const card = visual.querySelector(".digital-art-card b");

    visual.querySelectorAll(".digital-mode").forEach(button => {
        button.addEventListener("click", () => {
            const mode = modes[button.dataset.mode];
            if (!mode) return;

            visual.dataset.active = button.dataset.mode;
            visual.querySelectorAll(".digital-mode").forEach(item => {
                const active = item === button;
                item.classList.toggle("active", active);
                item.setAttribute("aria-pressed", String(active));
            });

            kicker.textContent = mode.kicker;
            title.innerHTML = mode.title;
            description.textContent = mode.description;
            link.firstChild.textContent = mode.link + " ";
            card.innerHTML = mode.card;
        });
    });
})();

/* COSMOS DIGITAL PLAYGROUND INTERACTIONS */
(() => {
  const root = document.getElementById("digitalPlayground");
  if (!root || root.dataset.initialized) return;
  root.dataset.initialized = "true";

  const $ = id => document.getElementById(id);
  const closeButton = root.querySelector(".dp-close");
  let previousFocus = null;
  let gameTimer = null;
  let gameActive = false;
  let score = 0;
  let best = Number(localStorage.getItem("cosmosOrbitBest") || 0);
  let timeLeft = 20;
  let gameMove = null;
  let conceptText = "";

  function openPlayground() {
    previousFocus = document.activeElement;
    root.classList.add("is-open");
    root.setAttribute("aria-hidden", "false");
    document.body.classList.add("digital-playground-open");
    closeButton.focus();
  }

  function closePlayground() {
    root.classList.remove("is-open");
    root.setAttribute("aria-hidden", "true");
    document.body.classList.remove("digital-playground-open");
    if (previousFocus) previousFocus.focus();
  }

  document.querySelectorAll(".digital-playground-open").forEach(b => b.addEventListener("click", openPlayground));
  closeButton.addEventListener("click", closePlayground);
  root.addEventListener("click", e => { if (e.target === root) closePlayground(); });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && root.classList.contains("is-open")) closePlayground();
  });

  const tabs = root.querySelectorAll("[data-dp-tab]");
  const pages = root.querySelectorAll("[data-dp-page]");
  tabs.forEach(tab => tab.addEventListener("click", () => {
    tabs.forEach(t => t.classList.toggle("active", t === tab));
    pages.forEach(p => { p.hidden = p.dataset.dpPage !== tab.dataset.dpTab; });
  }));

  /* MOTION STUDIO */
  const stage = $("dpStage");
  const speed = $("dpSpeed");
  const speedNames = ["Very slow", "Slow", "Normal", "Fast", "Very fast"];

  root.querySelectorAll("[data-motion]").forEach(button => {
    if (button.tagName !== "BUTTON") return;
    button.addEventListener("click", () => {
      const motion = button.dataset.motion;
      stage.dataset.motion = motion;
      root.querySelectorAll(".dp-motion-options button").forEach(b =>
        b.classList.toggle("active", b === button)
      );
    });
  });

  function updateSpeed() {
    const value = Number(speed.value);
    $("dpSpeedValue").textContent = speedNames[value - 1];
    const duration = 7 - value;
    stage.querySelectorAll("*").forEach(el => {
      if (getComputedStyle(el).animationName !== "none") {
        el.style.animationDuration = duration + "s";
      }
    });
  }
  speed.addEventListener("input", updateSpeed);

  root.querySelectorAll("[data-atmosphere]").forEach(button => {
    button.addEventListener("click", () => {
      stage.dataset.atmosphere = button.dataset.atmosphere;
      root.querySelectorAll(".dp-atmospheres button").forEach(b =>
        b.classList.toggle("active", b === button)
      );
    });
  });

  $("dpPause").addEventListener("click", () => {
    const paused = stage.classList.toggle("is-paused");
    $("dpPause").textContent = paused ? "Resume motion" : "Pause motion";
  });

  $("dpBurst").addEventListener("click", () => {
    for (let i = 0; i < 24; i++) {
      const particle = document.createElement("i");
      particle.className = "dp-particle";
      particle.style.left = (35 + Math.random() * 30) + "%";
      particle.style.top = (30 + Math.random() * 40) + "%";
      particle.style.setProperty("--dx", (Math.random() * 300 - 150) + "px");
      particle.style.setProperty("--dy", (Math.random() * 260 - 130) + "px");
      stage.appendChild(particle);
      particle.addEventListener("animationend", () => particle.remove(), { once: true });
    }
  });

  /* CATCH THE ORBIT GAME */
  const arena = $("dpArena");
  const target = $("dpTarget");
  const gameMessage = $("dpGameMessage");

  $("dpBest").textContent = String(best).padStart(2, "0");

  function moveTarget() {
    const maxX = Math.max(0, arena.clientWidth - target.offsetWidth);
    const maxY = Math.max(0, arena.clientHeight - target.offsetHeight);
    target.style.left = Math.round(Math.random() * maxX) + "px";
    target.style.top = Math.round(Math.random() * maxY) + "px";
  }

  function finishGame() {
    gameActive = false;
    clearInterval(gameTimer);
    clearTimeout(gameMove);
    target.hidden = true;
    gameMessage.hidden = false;
    gameMessage.innerHTML = "Time is up!<br><span>You scored " + score + " points. Try again and beat your best.</span>";
    $("dpStart").textContent = "Play again ↗";
    if (score > best) {
      best = score;
      localStorage.setItem("cosmosOrbitBest", String(best));
      $("dpBest").textContent = String(best).padStart(2, "0");
    }
  }

  function startGame() {
    clearInterval(gameTimer);
    clearTimeout(gameMove);
    score = 0;
    timeLeft = 20;
    gameActive = true;
    $("dpScore").textContent = "00";
    $("dpTimer").textContent = "20";
    $("dpStart").textContent = "Game running…";
    gameMessage.hidden = true;
    target.hidden = false;
    moveTarget();

    function scheduleMove() {
      if (!gameActive) return;
      gameMove = setTimeout(() => {
        moveTarget();
        scheduleMove();
      }, 950);
    }
    scheduleMove();

    gameTimer = setInterval(() => {
      timeLeft--;
      $("dpTimer").textContent = String(timeLeft).padStart(2, "0");
      if (timeLeft <= 0) finishGame();
    }, 1000);
  }

  target.addEventListener("click", () => {
    if (!gameActive) return;
    score++;
    $("dpScore").textContent = String(score).padStart(2, "0");
    moveTarget();
  });

  $("dpStart").addEventListener("click", () => {
    if (!gameActive) startGame();
  });

  /* LIVE CONCEPT BUILDER */
  const mockup = $("dpMockup");
  const type = $("dpType");
  const audience = $("dpAudience");
  const idea = $("dpIdea");

  function refreshMockup() {
    const selectedType = type.value;
    $("dpMockType").textContent = selectedType.toUpperCase();
    const titles = {
      "Creative portfolio": "Make your<br>next move.",
      "Business website": "Your business.<br>Made clearer.",
      "Online store": "Find something<br>you love.",
      "Web application": "A smarter way<br>to work.",
      "Interactive experience": "Step inside<br>the idea."
    };
    $("dpMockTitle").innerHTML = titles[selectedType] || "Make your<br>next move.";
    $("dpMockDesc").textContent = idea.value.trim() || "A digital space made to bring good ideas to life.";
    $("dpMockBrand").textContent = selectedType === "Online store" ? "OBJECTS." : "STUDIO.";
  }

  type.addEventListener("change", refreshMockup);
  idea.addEventListener("input", refreshMockup);

  root.querySelectorAll("[data-style]").forEach(button => {
    button.addEventListener("click", () => {
      mockup.dataset.style = button.dataset.style;
      root.querySelectorAll("[data-style]").forEach(b => b.classList.toggle("active", b === button));
    });
  });

  root.querySelectorAll("[data-palette]").forEach(button => {
    button.addEventListener("click", () => {
      mockup.dataset.palette = button.dataset.palette;
      root.querySelectorAll("[data-palette]").forEach(b => b.classList.toggle("active", b === button));
    });
  });

  $("dpBuild").addEventListener("click", () => {
    const features = [...root.querySelectorAll(".dp-feature-options input:checked")].map(x => x.value);
    const style = mockup.dataset.style;
    const palette = mockup.dataset.palette;
    const description = idea.value.trim() || "A new digital experience.";
    conceptText =
      "COSMOS NEBULA — PROJECT CONCEPT\n\n" +
      "Project: " + type.value + "\n" +
      "Audience: " + audience.value + "\n" +
      "Visual direction: " + style + "\n" +
      "Colour palette: " + palette + "\n" +
      "Features: " + (features.join(", ") || "To be decided") + "\n\n" +
      "Idea: " + description + "\n\n" +
      "Concept preview created with the COSMOS NEBULA Digital Playground.";

    $("dpResult").textContent = "Concept assembled · " + type.value + " · " + style + " direction · " + palette + " palette. Your choices are ready to share.";
    $("dpCopy").disabled = false;
    refreshMockup();
  });

  $("dpCopy").addEventListener("click", async () => {
    if (!conceptText) return;
    try {
      await navigator.clipboard.writeText(conceptText);
      $("dpCopy").textContent = "Concept copied ✓";
    } catch {
      const field = document.createElement("textarea");
      field.value = conceptText;
      document.body.appendChild(field);
      field.select();
      document.execCommand("copy");
      field.remove();
      $("dpCopy").textContent = "Concept copied ✓";
    }
  });

  root.querySelector(".dp-contact-link").addEventListener("click", closePlayground);
  updateSpeed();
  refreshMockup();
})();
/* END COSMOS DIGITAL PLAYGROUND INTERACTIONS */


/* COSMOS GLASS DOCK NAVIGATION */
(() => {
  const dock = document.querySelector(".cosmos-glass-dock");
  if (!dock || dock.dataset.ready) return;
  dock.dataset.ready = "true";
  dock.addEventListener("click", event => {
    const link = event.target.closest('a[href^="#service-"]');
    if (!link) return;
    const target = document.querySelector(link.getAttribute("href"));
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({ behavior: "smooth", block: "center" });
  });
})();
/* END COSMOS GLASS DOCK NAVIGATION */




/* COSMOS BRAND PANEL INTERACTION V1 */
document.addEventListener("DOMContentLoaded", () => {
    const toggle = document.getElementById("cosmosBrandToggle");
    const panel = document.getElementById("cosmosBrandPanel");
    if (!toggle || !panel || toggle.dataset.panelReady) return;

    toggle.dataset.panelReady = "true";

    const closePanel = () => {
        panel.hidden = true;
        toggle.classList.remove("is-panel-open");
        toggle.setAttribute("aria-expanded", "false");
    };

    toggle.addEventListener("click", event => {
        event.preventDefault();
        const opening = panel.hidden;
        panel.hidden = !opening;
        toggle.classList.toggle("is-panel-open", opening);
        toggle.setAttribute("aria-expanded", String(opening));
    });

    panel.querySelectorAll("a").forEach(link => {
        link.addEventListener("click", closePanel);
    });

    document.addEventListener("click", event => {
        if (!panel.hidden &&
            !panel.contains(event.target) &&
            !toggle.contains(event.target)) {
            closePanel();
        }
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && !panel.hidden) {
            closePanel();
            toggle.focus();
        }
    });
});
/* END COSMOS BRAND PANEL INTERACTION V1 */
