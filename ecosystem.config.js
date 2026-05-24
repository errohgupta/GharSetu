module.exports = {
  apps: [
    {
      name: "gharsetu",
      script: "npm",
      args: "start -- -p 3001",
      cwd: "/root/gharsetu",
      instances: "max",
      exec_mode: "cluster",
      env: {
        NODE_ENV: "production",
        MONGODB_URI: "mongodb://localhost:27017/gharsetu",
        NEXTAUTH_SECRET: "gharsetu-production-secret-x7K9mQ2vP4wE8nL6jR3tY5uA0cF1hD",
        NEXTAUTH_URL: "http://207.180.255.224",
        NEXT_PUBLIC_BASE_PATH: "/gharsetu",
        BASE_PATH: "/gharsetu",
        AUTH_TRUST_HOST: "true",
      },
      max_memory_restart: "500M",
      error_file: "/root/gharsetu/logs/error.log",
      out_file: "/root/gharsetu/logs/out.log",
      merge_logs: true,
    },
  ],
};
