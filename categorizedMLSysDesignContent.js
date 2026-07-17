const categorizedMLSysDesignContent = {
  "The ML System Design Interview": [
    { title: "Machine Learning Interviews Book — Chip Huyen", url: "https://huyenchip.com/ml-interviews-book/", notes: "NOTE: Free online. The best single resource on what ML interviews actually test." },
    { title: "Grokking the Machine Learning Interview — Educative", url: "https://www.educative.io/courses/grokking-the-machine-learning-interview" },
    { title: "Machine Learning Interview — khangich (GitHub)", url: "https://github.com/khangich/machine-learning-interview", notes: "NOTE: A large open collection of ML system design questions and worked answers." },
    { title: "ApplyingML — interviews with ML practitioners", url: "https://applyingml.com/", notes: "NOTE: How real practitioners actually approach these problems." },
    { title: "ByteByteGo — system design fundamentals", url: "https://bytebytego.com/", notes: "NOTE: For the general (non-ML) system design skills the interview also assumes." },
  ],
  "Problem Framing & Requirements": [
    { title: "Rules of Machine Learning — Google", url: "https://developers.google.com/machine-learning/guides/rules-of-ml", notes: "NOTE: Rule #1 is 'don't be afraid to launch a product without ML'. Read all 43." },
    { title: "Designing Machine Learning Systems — Chip Huyen", url: "https://huyenchip.com/books/", notes: "NOTE: The definitive book on this topic. Chapter 2 is framing." },
    { title: "Framing ML problems — Google ML Crash Course", url: "https://developers.google.com/machine-learning/problem-framing" },
    { title: "System Design for Discovery — Eugene Yan", url: "https://eugeneyan.com/writing/system-design-for-discovery/", notes: "NOTE: The 2x2 framing (offline/online × retrieval/ranking) that organizes most real systems." },
    { title: "What machine learning can and cannot do", url: "https://developers.google.com/machine-learning/guides/rules-of-ml#before_machine_learning" },
  ],
  "Data & Labelling Strategy": [
    { title: "Data Engineering Fundamentals — Designing ML Systems (ch.3)", url: "https://huyenchip.com/books/" },
    { title: "Weak supervision & programmatic labelling — Snorkel", url: "https://www.snorkel.org/blog/snorkel-programming", notes: "NOTE: When hand-labelling doesn't scale, write labelling functions instead." },
    { title: "Active learning overview", url: "https://neptune.ai/blog/active-learning-strategies-tools-use-cases", notes: "NOTE: Label the examples the model is most unsure about — get more from fewer labels." },
    { title: "Handling class imbalance", url: "https://developers.google.com/machine-learning/data-prep/construct/sampling-splitting/imbalanced-data" },
    { title: "Natural labels & feedback loops — Chip Huyen", url: "https://huyenchip.com/2022/01/02/real-time-machine-learning-challenges-and-solutions.html", notes: "NOTE: The best systems get labels for free from user behaviour. Design for that." },
  ],
  "Feature Engineering at Scale": [
    { title: "Feature Stores explained — Feast", url: "https://docs.feast.dev/", notes: "NOTE: Pairs with MLOps topic 03 — the same problem from the design side." },
    { title: "Feature Engineering — Designing ML Systems (ch.5)", url: "https://huyenchip.com/books/" },
    { title: "Training-serving skew — Google Rules of ML #29", url: "https://developers.google.com/machine-learning/guides/rules-of-ml#rule_29_the_best_way_to_make_sure_that_you_train_like_you_serve_is_to_save_the_set_of_features_used_at_serving_time_and_then_pipe_those_features_to_a_log_to_use_them_at_training_time", notes: "NOTE: The single most practical fix — log features at serving time and train on those." },
    { title: "Embedding-based Retrieval in Facebook Search (RESEARCH PAPER)", url: "https://arxiv.org/abs/2006.11632", notes: "NOTE: How embeddings actually get used at scale in a real product." },
    { title: "Feature engineering patterns — Machine Learning Design Patterns", url: "https://www.oreilly.com/library/view/machine-learning-design/9781098115777/" },
  ],
  "Model Selection & Training Strategy": [
    { title: "Rules of ML: start simple — Google", url: "https://developers.google.com/machine-learning/guides/rules-of-ml#rule_4_keep_the_first_model_simple_and_get_the_infrastructure_right", notes: "NOTE: Rule #4 — keep the first model simple and get the infrastructure right." },
    { title: "Wide & Deep Learning for Recommender Systems (RESEARCH PAPER)", url: "https://arxiv.org/abs/1606.07792", notes: "NOTE: Memorization + generalization. A classic architecture worth knowing by name." },
    { title: "Deep Neural Networks for YouTube Recommendations (RESEARCH PAPER)", url: "https://static.googleusercontent.com/media/research.google.com/en//pubs/archive/45530.pdf", notes: "NOTE: THE canonical two-stage (candidate generation → ranking) paper. Read it." },
    { title: "Applying Deep Learning to Airbnb Search (RESEARCH PAPER)", url: "https://arxiv.org/abs/1810.09591", notes: "NOTE: Refreshingly honest about what didn't work. Rare and valuable." },
    { title: "Model selection — Designing ML Systems (ch.6)", url: "https://huyenchip.com/books/" },
  ],
  "Evaluation: Offline & Online": [
    { title: "Offline vs online evaluation — Eugene Yan", url: "https://eugeneyan.com/writing/mlops-101/" },
    { title: "A/B testing fundamentals", url: "https://exp-platform.com/", notes: "NOTE: Microsoft's experimentation platform group — the authoritative source on online controlled experiments." },
    { title: "Ranking metrics: NDCG, MAP, MRR explained", url: "https://www.evidentlyai.com/ranking-metrics/ndcg-metric", notes: "NOTE: You WILL be asked to pick a ranking metric. Know why NDCG." },
    { title: "Metrics for recommender systems — Eugene Yan", url: "https://eugeneyan.com/writing/recsys-metrics/" },
    { title: "Trustworthy Online Controlled Experiments (book)", url: "https://experimentguide.com/", notes: "NOTE: The definitive A/B testing book." },
    { title: "Guardrail metrics & why online ≠ offline", url: "https://developers.google.com/machine-learning/guides/rules-of-ml#rule_2_first_design_and_implement_metrics" },
  ],
  "Serving, Latency & Scale": [
    { title: "Real-time machine learning: challenges and solutions — Chip Huyen", url: "https://huyenchip.com/2022/01/02/real-time-machine-learning-challenges-and-solutions.html", notes: "NOTE: The best article on online vs batch architecture decisions." },
    { title: "Real-time recommendations — Eugene Yan", url: "https://eugeneyan.com/writing/real-time-recommendations/" },
    { title: "Uber Michelangelo — an ML platform in production", url: "https://www.uber.com/en-IN/blog/michelangelo-machine-learning-platform/", notes: "NOTE: A real end-to-end platform, described by the team that built it." },
    { title: "Latency numbers every programmer should know", url: "https://gist.github.com/jboner/2841832", notes: "NOTE: Memorize the orders of magnitude. You'll reason with these live in interviews." },
    { title: "Model serving & inference optimization", url: "https://docs.vllm.ai/en/latest/", articleLink: "https://huyenchip.com/2023/04/11/llm-engineering.html", articleTitle: "LLM engineering in production" },
  ],
  "Retrieval & Ranking Systems": [
    { title: "Patterns for personalization in recommendations — Eugene Yan", url: "https://eugeneyan.com/writing/patterns/", notes: "NOTE: The best overview of RecSys system patterns anywhere." },
    { title: "Deep Neural Networks for YouTube Recommendations (RESEARCH PAPER)", url: "https://static.googleusercontent.com/media/research.google.com/en//pubs/archive/45530.pdf", notes: "NOTE: The two-stage architecture that underlies almost every large recommender." },
    { title: "Two-tower models / embedding retrieval explained", url: "https://cloud.google.com/blog/products/ai-machine-learning/scaling-deep-retrieval-tensorflow-two-towers-architecture" },
    { title: "Approximate nearest neighbour search — FAISS", url: "https://github.com/facebookresearch/faiss/wiki", notes: "NOTE: Pairs with GenAI topic 05. Same ANN machinery, different application." },
    { title: "Learning to Rank overview", url: "https://en.wikipedia.org/wiki/Learning_to_rank", notes: "NOTE: Pointwise vs pairwise vs listwise — know the distinction." },
    { title: "Recommender Systems, Not Just Recommender Models — Nvidia", url: "https://medium.com/nvidia-merlin/recommender-systems-not-just-recommender-models-485c161c755e", notes: "NOTE: The four stages of a real recommender. Excellent framing." },
  ],
  "Case Studies & Common Pitfalls": [
    { title: "ML System Design case studies — Evidently AI (500+ real writeups)", url: "https://www.evidentlyai.com/ml-system-design", notes: "NOTE: A curated database of how real companies built real ML systems. Goldmine." },
    { title: "Applied ML — papers & blogs by company (GitHub)", url: "https://github.com/eugeneyan/applied-ml", notes: "NOTE: Eugene Yan's famous list, organized by problem type." },
    { title: "Airbnb Search: what didn't work (RESEARCH PAPER)", url: "https://arxiv.org/abs/1810.09591" },
    { title: "Hidden Technical Debt in Machine Learning Systems (RESEARCH PAPER)", url: "https://proceedings.neurips.cc/paper/2015/file/86df7dcfd896fcaf2674f757a2463eba-Paper.pdf", notes: "NOTE: The failure modes to design against. Also in the MLOps track." },
    { title: "Rules of Machine Learning — Google", url: "https://developers.google.com/machine-learning/guides/rules-of-ml", notes: "NOTE: Worth a second read once you've done a few designs. It lands differently." },
  ],
};

export default categorizedMLSysDesignContent;
