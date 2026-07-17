const categorizedMLOpsContent = {
  "Serving & Packaging": [
    { title: "Docker — Get Started (official)", url: "https://docs.docker.com/get-started/" },
    { title: "Docker for Data Science / ML — freeCodeCamp", url: "https://www.freecodecamp.org/news/docker-for-data-science-and-machine-learning/" },
    { title: "FastAPI — official docs", url: "https://fastapi.tiangolo.com/" },
    { title: "Serve an ML model with FastAPI", url: "https://testdriven.io/blog/fastapi-machine-learning/" },
    { title: "BentoML — Introduction", url: "https://docs.bentoml.com/en/latest/get-started/introduction.html" },
    { title: "NVIDIA Triton Inference Server", url: "https://docs.nvidia.com/deeplearning/triton-inference-server/user-guide/docs/index.html" },
    { title: "TorchServe — serving PyTorch models", url: "https://pytorch.org/serve/" },
    { title: "Batch vs. real-time (online) inference", url: "https://huyenchip.com/2020/12/27/real-time-machine-learning.html", notes: "NOTE: Chip Huyen on the batch/streaming split and why it matters." },
  ],
  "Pipelines & Automation": [
    { title: "CI/CD for Machine Learning — GitLab primer", url: "https://about.gitlab.com/topics/ci-cd/machine-learning-ci-cd/" },
    { title: "GitHub Actions — Quickstart", url: "https://docs.github.com/en/actions/quickstart" },
    { title: "CML — Continuous Machine Learning (CI/CD for ML)", url: "https://cml.dev/" },
    { title: "Apache Airflow — Core Concepts", url: "https://airflow.apache.org/docs/apache-airflow/stable/core-concepts/index.html" },
    { title: "Prefect — Getting Started", url: "https://docs.prefect.io/latest/getting-started/quickstart/" },
    { title: "Kubeflow Pipelines — Introduction", url: "https://www.kubeflow.org/docs/components/pipelines/overview/" },
    { title: "Kubernetes — Basics (interactive tutorial)", url: "https://kubernetes.io/docs/tutorials/kubernetes-basics/" },
    { title: "Deploying a model container to Kubernetes", url: "https://mlinproduction.com/k8s-fundamentals-for-ml-part-1/" },
  ],
  "Tracking & Monitoring": [
    { title: "MLflow — official docs", url: "https://mlflow.org/docs/latest/index.html" },
    { title: "Weights & Biases — Quickstart", url: "https://docs.wandb.ai/quickstart" },
    { title: "DVC — Data Version Control (Get Started)", url: "https://dvc.org/doc/start" },
    { title: "Made With ML — Experiment Tracking", url: "https://madewithml.com/courses/mlops/experiment-tracking/" },
    { title: "Evidently AI — ML monitoring & drift detection", url: "https://docs.evidentlyai.com/" },
    { title: "Monitoring ML models in production — Chip Huyen", url: "https://huyenchip.com/2022/02/07/data-distribution-shifts-and-monitoring.html", notes: "NOTE: Data distribution shifts and how to monitor for them — the canonical read." },
    { title: "A Framework for ML Observability", url: "https://arize.com/blog-course/ml-observability-the-essentials/" },
  ],
  "Cloud Platforms & LLMOps": [
    { title: "AWS SageMaker — Developer Guide", url: "https://docs.aws.amazon.com/sagemaker/latest/dg/whatis.html" },
    { title: "GCP Vertex AI — Introduction", url: "https://cloud.google.com/vertex-ai/docs/start/introduction-unified-platform" },
    { title: "Azure Machine Learning — What is it?", url: "https://learn.microsoft.com/en-us/azure/machine-learning/overview-what-is-azure-machine-learning" },
    { title: "vLLM — fast LLM serving (docs)", url: "https://docs.vllm.ai/en/latest/" },
    { title: "Quantization for serving — Hugging Face guide", url: "https://huggingface.co/docs/transformers/main_classes/quantization" },
    { title: "Deploying LLMs — Chip Huyen (LLM engineering)", url: "https://huyenchip.com/2023/04/11/llm-engineering.html" },
    { title: "Full Stack Deep Learning — LLMOps lecture", url: "https://fullstackdeeplearning.com/llm-bootcamp/spring-2023/llmops/" },
  ],
};

export default categorizedMLOpsContent;
