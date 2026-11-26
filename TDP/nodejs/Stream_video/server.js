const http = require("http");
const fs = require("fs");
const path = require("path");

const percorsoVideo = path.join(__dirname, "Italien - Deutschland Highlights _ Handball-WM 2025 _ Sportschau_720p50.mp4");

const server = http.createServer((req, res) => {
    switch (req.url) {
        case "/":
            const range = req.headers.range;
            
            let dimensioneTotale;
            try {
                dimensioneTotale = fs.statSync(percorsoVideo).size;
            } catch (errore) {
                res.writeHead(404, { "Content-Type": "text/plain" });
                res.end("404 Video non trovato");
                break;
            }

           if (!range) {
                const streamIntero = fs.createReadStream(percorsoVideo);

                streamIntero.on("open", () => {
                    res.writeHead(200, {
                        "Content-Length": dimensioneTotale,
                        "Accept-Ranges": "bytes",
                        "Content-Type": "video/mp4"
                    });
                    streamIntero.pipe(res);
                });

                streamIntero.on("error", () => {
                    res.writeHead(500, { "Content-Type": "text/plain" });
                    res.end("500 Errore del server");
                });
                break;
            }

            const dimensioneChunk = 10 ** 6;
            const start = Number(range.replace("bytes=", "").split("-")[0]);
            const end = Math.min(start + dimensioneChunk - 1, dimensioneTotale - 1);
            const lunghezzaContenuto = end - start + 1;

            const stream = fs.createReadStream(percorsoVideo, { start: start, end: end });

            stream.on("open", () => {
                res.writeHead(206, {
                    "Content-Range": "bytes " + start + "-" + end + "/" + dimensioneTotale,
                    "Accept-Ranges": "bytes",
                    "Content-Length": lunghezzaContenuto,
                    "Content-Type": "video/mp4"
                });
                stream.pipe(res);
            });

            stream.on("error", () => {
                res.writeHead(500, { "Content-Type": "text/plain" });
                res.end("500 Errore del server");
            });
            break;

        default:
            res.writeHead(404, { "Content-Type": "text/plain" });
            res.end("404 Pagina non trovata");
    }
});

server.listen(3000, "127.0.0.1", () => {
    console.log("Server avviato su http://127.0.0.1:3000");
});