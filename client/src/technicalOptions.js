import {technologyNames} from './technologyRegistry';
// Suggestions only: custom values and existing profile values remain supported.
export const technicalOptions={
 name:['React','React Native','Next.js','Angular','Vue.js','Nuxt.js','Svelte','JavaScript','TypeScript','HTML','CSS','Sass','Tailwind CSS','Bootstrap','Material UI','Redux','Node.js','Express.js','NestJS','Java','Spring Boot','Python','Django','Flask','FastAPI','C','C++','C#','.NET','ASP.NET Core','Go','Rust','PHP','Laravel','Ruby','Ruby on Rails','Swift','Kotlin','Dart','Flutter','SQL','MySQL','PostgreSQL','SQL Server','Oracle','SQLite','MongoDB','Redis','Elasticsearch','GraphQL','REST APIs','WebSockets','Git','GitHub','GitLab','Docker','Kubernetes','Terraform','Jenkins','GitHub Actions','AWS','Azure','Google Cloud','Linux','Nginx','Apache Kafka','RabbitMQ','Databricks','Apache Spark','Pandas','NumPy','TensorFlow','PyTorch','scikit-learn','OpenAI API','LangChain','LangGraph','RAG','MCP','Playwright','Cypress','Selenium','Jest','Vitest','Testing Library','Figma','Power BI','Tableau','Other'],
 category:['Frontend','Backend','Full Stack','Programming Language','Mobile Development','Database','Cloud','DevOps','AI & Machine Learning','Data Engineering','Data Analytics','Testing & QA','UI/UX Design','Security','Networking','Tools & Platforms','Other'],
 level:['Beginner','Intermediate','Advanced','Expert','Other']
};

technicalOptions.name=[...new Set([...technicalOptions.name,...technologyNames])].sort((a,b)=>a.localeCompare(b));
