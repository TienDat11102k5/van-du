# syntax=docker/dockerfile:1

FROM golang:1.25-alpine AS builder

WORKDIR /src
COPY go.mod ./
RUN go mod download

COPY . .
RUN CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -trimpath -ldflags="-s -w" -o /out/vandu-api ./cmd/api

FROM gcr.io/distroless/static-debian12:nonroot

WORKDIR /app
COPY --from=builder /out/vandu-api /app/vandu-api

ENV PORT=8080
ENV LOG_FORMAT=json
EXPOSE 8080

USER nonroot:nonroot
ENTRYPOINT ["/app/vandu-api"]
