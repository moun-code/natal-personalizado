// "Ana e Pedro", "Ana, Pedro" ou "Ana/Pedro" são duas crianças; "Maria Luísa" e "João da Silva" são uma só
export const variosNomes = (v: string) => /[,&+/;]|\s+e\s+/i.test(v);
export const MSG_VARIOS_NOMES = "Cada vídeo é feito para uma criança só. Escreva apenas um nome.";
