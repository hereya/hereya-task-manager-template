"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createServer = createServer;
const mcp_js_1 = require("@modelcontextprotocol/sdk/server/mcp.js");
const index_js_1 = require("./tools/index.js");
const index_js_2 = require("./prompts/index.js");
function createServer() {
    const server = new mcp_js_1.McpServer({
        name: "hereya-task-manager",
        version: "1.0.0",
    }, {
        capabilities: {
            tools: {},
            prompts: {},
        },
    });
    (0, index_js_1.registerTools)(server);
    (0, index_js_2.registerPrompts)(server);
    return server;
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoic2VydmVyLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsic2VydmVyLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7O0FBSUEsb0NBa0JDO0FBdEJELG9FQUFvRTtBQUNwRSwrQ0FBaUQ7QUFDakQsaURBQXFEO0FBRXJELFNBQWdCLFlBQVk7SUFDMUIsTUFBTSxNQUFNLEdBQUcsSUFBSSxrQkFBUyxDQUMxQjtRQUNFLElBQUksRUFBRSxxQkFBcUI7UUFDM0IsT0FBTyxFQUFFLE9BQU87S0FDakIsRUFDRDtRQUNFLFlBQVksRUFBRTtZQUNaLEtBQUssRUFBRSxFQUFFO1lBQ1QsT0FBTyxFQUFFLEVBQUU7U0FDWjtLQUNGLENBQ0YsQ0FBQztJQUVGLElBQUEsd0JBQWEsRUFBQyxNQUFNLENBQUMsQ0FBQztJQUN0QixJQUFBLDBCQUFlLEVBQUMsTUFBTSxDQUFDLENBQUM7SUFFeEIsT0FBTyxNQUFNLENBQUM7QUFDaEIsQ0FBQyIsInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB7IE1jcFNlcnZlciB9IGZyb20gXCJAbW9kZWxjb250ZXh0cHJvdG9jb2wvc2RrL3NlcnZlci9tY3AuanNcIjtcbmltcG9ydCB7IHJlZ2lzdGVyVG9vbHMgfSBmcm9tIFwiLi90b29scy9pbmRleC5qc1wiO1xuaW1wb3J0IHsgcmVnaXN0ZXJQcm9tcHRzIH0gZnJvbSBcIi4vcHJvbXB0cy9pbmRleC5qc1wiO1xuXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlU2VydmVyKCk6IE1jcFNlcnZlciB7XG4gIGNvbnN0IHNlcnZlciA9IG5ldyBNY3BTZXJ2ZXIoXG4gICAge1xuICAgICAgbmFtZTogXCJoZXJleWEtdGFzay1tYW5hZ2VyXCIsXG4gICAgICB2ZXJzaW9uOiBcIjEuMC4wXCIsXG4gICAgfSxcbiAgICB7XG4gICAgICBjYXBhYmlsaXRpZXM6IHtcbiAgICAgICAgdG9vbHM6IHt9LFxuICAgICAgICBwcm9tcHRzOiB7fSxcbiAgICAgIH0sXG4gICAgfVxuICApO1xuXG4gIHJlZ2lzdGVyVG9vbHMoc2VydmVyKTtcbiAgcmVnaXN0ZXJQcm9tcHRzKHNlcnZlcik7XG5cbiAgcmV0dXJuIHNlcnZlcjtcbn1cbiJdfQ==