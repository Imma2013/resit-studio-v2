brew install gh
winget install --id GitHub.cli
(type -p wget >/dev/null || (sudo apt update && sudo apt install wget -y)) 	&& sudo mkdir -p -m 755 /etc/apt/keyrings 	&& out=$(mktemp) && wget -nv -O$out https://cli.github.com/packages/githubcli-archive-keyring.gpg 	&& cat $out | sudo tee /etc/apt/keyrings/githubcli-archive-keyring.gpg > /dev/null 	&& sudo chmod go+r /etc/apt/keyrings/githubcli-archive-keyring.gpg 	&& sudo mkdir -p -m 755 /etc/apt/sources.list.d 	&& echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/githubcli-archive-keyring.gpg] https://cli.github.com/packages stable main" | sudo tee /etc/apt/sources.list.d/github-cli.list > /dev/null 	&& sudo apt update 	&& sudo apt install gh -y
gh auth login
npm install convex
sudo apt update
sudo apt install nodejs npm
npm install convex
npx convex dev
npm install -g firebase-tools
npm config set prefix ~/.local
PATH=~/.local/bin:$PATH
source ~/.profile
npm install -g npm-check-updates
curl -sL https://firebase.tools | bash
firebase login
npm install -g @stripe/cli
npx @stripe/cli login
pnpm i -g vercel
npm i -g vercel
curl -o- https://githubusercontent.com | bash
sudo apt update
sudo apt install nodejs npm -y
npm i -g vercel
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.6/install.sh | bash
export NVM_DIR="$([ -z "${XDG_CONFIG_HOME-}" ] && printf %s "${HOME}/.nvm" || printf %s "${XDG_CONFIG_HOME}/nvm")"
[ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh" # This loads nvm
npm i -g vercel
git clone https://github.com/vercel/vercel
cd vercel
corepack enable
pnpm install
pnpm build
pnpm lint
pnpm test-unit
login
npm i -g vercel
agy
[200~curl -fsSL https://antigravity.google/cli/install.sh | bash~
curl -fsSL https://antigravity.google/cli/install.sh | bash
agy
echo 'export PATH="/home/lloydebnchenge/.local/bin:$PATH"' >> ~/.bashrc && source ~/.bashrc
agy
vercel login
render login
agy
