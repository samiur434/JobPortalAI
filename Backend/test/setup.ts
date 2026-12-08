// Lets the tests run without a .env file or a network token
process.env.JWT_SECRET ||= "test-secret";
process.env.EMBEDDING_PROVIDER = "local";
